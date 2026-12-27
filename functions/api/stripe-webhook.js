// POST /api/stripe-webhook — Stripe webhook receiver.
// Verifies the Stripe signature with Web Crypto HMAC-SHA256 over the RAW
// body using STRIPE_WEBHOOK_SECRET. On checkout.session.completed it
// regenerates the programme from session metadata and emails it via Resend.
// Always returns 200 quickly for verified events; email failure is logged,
// never thrown (Stripe would otherwise retry forever).
import { generateProgramme, encodeInputs, foundingBonusHtml } from '../lib/programme.js';
import { sendEmail } from '../lib/email.js';
import { programmePdfBase64 } from '../lib/pdf.js';
import { getLead, saveLead, newToken, scheduleMessages, buyerMessages, abandonedCheckoutMessages, cancelLeadSchedule } from '../lib/flows.js';

async function verifyStripeSignature(rawBody, signatureHeader, secret) {
  // Stripe header: t=<timestamp>,v1=<hmac hex>[,v1=...]
  if (!signatureHeader || !secret) return false;
  const parts = Object.fromEntries(signatureHeader.split(',').map(function (p) {
    const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)];
  }));
  if (!parts.t || !parts.v1) return false;
  // Reject timestamps older than 5 minutes (replay protection).
  if (Math.abs(Date.now() / 1000 - parseInt(parts.t, 10)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(parts.t + '.' + rawBody));
  const expected = Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  // Constant-time-ish comparison over the hex strings.
  if (expected.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const rawBody = await request.text();
  const signature = request.headers.get('stripe-signature') || '';
  const ok = await verifyStripeSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return new Response('Invalid signature', { status: 400 });

  let event;
  try { event = JSON.parse(rawBody); } catch (e) { return new Response('Bad JSON', { status: 400 }); }
  if (event.type === 'checkout.session.expired') {
    try {
      const session = event.data.object;
      const md = session.metadata || {};
      const email = (session.customer_details && session.customer_details.email) || md.lead_email;
      if (email) {
        const lead = await getLead(env, email.toLowerCase());
        if (lead && lead.marketing === true && lead.status !== 'purchased' && lead.status !== 'unsubscribed') {
          lead.status = 'checkout_abandoned';
          await saveLead(env, lead);
          const siteUrl = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
          await scheduleMessages(env, lead, abandonedCheckoutMessages(env, lead, siteUrl + '/build.html?utm_source=email&utm_medium=abandoned_checkout'));
        }
      }
    } catch (e) { console.log('Expired checkout flow error', String(e).slice(0, 200)); }
    return Response.json({ received: true, handled: event.type });
  }
  if (event.type !== 'checkout.session.completed') {
    return Response.json({ received: true, ignored: event.type });
  }

  try {
    const session = event.data.object;
    // Retrieve the full session server-side (metadata + customer email).
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(session.id), {
      headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY },
    });
    const full = await res.json().catch(() => ({}));
    if (!res.ok) { console.log('Webhook: session retrieve failed', res.status); return Response.json({ received: true }); }
    const md = full.metadata || {};
    const email = full.customer_details && full.customer_details.email;
    if (!email) { console.log('Webhook: no customer email on session', session.id); return Response.json({ received: true }); }
    const inputs = {
      name: md.name || 'Player', position: md.position, ageBand: md.age_band,
      days: parseInt(md.days || '3', 10), equipment: md.equipment,
      limiter: md.limiter || null, jumpLevel: md.jump_level, goals: md.goals || '',
      addStrength: md.add_strength === '1', addNutrition: md.add_nutrition === '1',
      pain: md.pain || 'No',
      heightCm: md.height_cm, standingReachCm: md.standing_reach_cm, jumpReachCm: md.jump_reach_cm,
      jumpStyle: md.jump_style, approachGain: md.approach_gain, trainingHistory: md.training_history,
      strengthMarker: md.strength_marker, ankleMobility: md.ankle_mobility, landing: md.landing,
      schedule: md.schedule, goal: md.goal,
      // Cover date is the purchase date, not the day the link is opened.
      date: full.created ? new Date(full.created * 1000).toISOString().slice(0, 10) : undefined,
    };
    const programme = generateProgramme(inputs);
    const siteUrl = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
    const link = siteUrl + '/programme.html?data=' + encodeInputs(inputs);
    const founding = (md.offer === 'launch19' || md.offer === 'founding17');
    const delivery = await sendEmail(env, {
      to: email,
      subject: 'Your VERT LAB 6-week custom build is here',
      html: `<p>Hi ${escapeHtml(inputs.name)},</p><p>Thanks for joining VERT LAB — your 6-week programme is below. Email cannot be interactive, so to use the interactive version with a session log you can fill in, view it here: <a href="${link}">View your interactive programme and log it here</a></p>${programme.html}${founding ? foundingBonusHtml(inputs.name) : ''}<p><strong>14-day fit guarantee:</strong> if the plan doesn't fit you, reply within 14 days and we'll rebuild it or refund you.</p><p>Train well, land soft.<br>VERT LAB — Build your bounce.</p>`,
      text: `Hi ${inputs.name},\n\nThanks for joining VERT LAB. View / print your programme: ${link}\n\n${programme.text}`,
      attachments: [{ filename: 'VERT-LAB-Programme-' + inputs.name.replace(/[^a-z0-9]+/gi, '-') + '.pdf', content: programmePdfBase64(programme) }],
    });
    // Day 2 "did it arrive?" follow-up, scheduled via Resend scheduled_at
    // (2 days after payment). If Resend rejects the scheduled send, the
    // programme email above has already been delivered, so this is logged
    // only and never blocks the webhook.
    const day2At = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await sendEmail(env, {
      to: email,
      subject: 'Did your VERT LAB programme arrive?',
      html: `<p>Hi ${escapeHtml(inputs.name)},</p><p>Quick check-in — did your 6-week VERT LAB programme arrive safely?</p><p>You can view / print it any time here: <a href="${link}">${link}</a></p><p>If it didn't arrive, reply to this email or email ${escapeHtml(env.SUPPORT_EMAIL || 'support@vertlab.co.uk')} and we'll resend it.</p><p>VERT LAB</p>`,
      text: `Hi ${inputs.name},\n\nDid your 6-week VERT LAB programme arrive safely?\nView / print it: ${link}\n\nIf not, reply to this email and we'll resend it.\n\nVERT LAB`,
      scheduledAt: day2At,
    });
    // promo_code is metadata only — it never changes programme generation,
    // which is regenerated from the other metadata fields above.
    // Mark buyer, cancel sales sequence, schedule week-3 + review/referral.
    try {
      const leadEmail = (md.lead_email || email).toLowerCase();
      let lead = await getLead(env, leadEmail) || await getLead(env, email.toLowerCase());
      if (!lead) lead = { email: email.toLowerCase(), unsubscribeToken: newToken(), scheduled: [], marketing: false, createdAt: new Date().toISOString() };
      lead.firstName = inputs.name;
      lead.position = inputs.position;
      lead.pain = inputs.pain;
      lead.result = inputs.limiter;
      lead.status = 'purchased';
      lead.purchasedAt = new Date().toISOString();
      lead.offer = md.offer || '';
      if (!lead.unsubscribeToken) lead.unsubscribeToken = newToken();
      await cancelLeadSchedule(env, lead, ['taster_followup', 'abandoned_checkout', 'abandoned_questionnaire']);
      await saveLead(env, lead);
      if (lead.marketing === true) {
        await scheduleMessages(env, lead, buyerMessages(env, lead, link));
      }
    } catch (e) { console.log('Buyer flow error', String(e).slice(0, 200)); }
    console.log('Webhook: programme email', delivery.sent ? 'sent' : 'FAILED ' + (delivery.reason || ''), 'for session', session.id, 'offer:', md.offer || '');
  } catch (e) {
    console.log('Webhook handler error (logged, 200 returned)', String(e).slice(0, 300));
  }
  return Response.json({ received: true });
}
function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
