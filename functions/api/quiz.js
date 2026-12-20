// POST /api/quiz — merged limiter test + free taster delivery.
// Result is shown client-side instantly. This endpoint validates consent,
// saves the lead with status/UTM when KV is bound, generates Week 1 Session 1
// from the same custom build, and emails it with a PDF attachment.
import { sendEmail } from '../lib/email.js';
import { generateTaster, encodeInputs } from '../lib/programme.js';
import { tasterPdfBase64 } from '../lib/pdf.js';
import { getOffer } from '../lib/offer.js';
import { getLead, saveLead, newToken, scheduleMessages, tasterMessages, cancelLeadSchedule } from '../lib/flows.js';

const LIMITERS = ['Strength', 'Power', 'Mechanics', 'Recovery'];

export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) { /* invalid body */ }
  const email = String(body.email || '').trim();
  const parentEmail = String(body.parentEmail || '').trim();
  const firstName = String(body.firstName || '').trim().slice(0, 60);
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const result = LIMITERS.includes(body.result) ? body.result : 'Power';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const under18 = answers.ageBand === '13-15' || answers.ageBand === '16-18';
  if (!validEmail || !firstName) {
    return Response.json({ ok: false, error: 'Valid first name and email required.' }, { status: 400 });
  }
  if (under18 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
    return Response.json({ ok: false, error: 'Parent/guardian email required for under-18s.' }, { status: 400 });
  }
  const inputs = {
    name: firstName, position: answers.position, ageBand: answers.ageBand,
    days: parseInt(answers.days || '3', 10), equipment: answers.equipment,
    limiter: result, jumpLevel: answers.jumpLevel, goals: answers.goals || '',
    pain: answers.pain || 'No',
  };
  const taster = generateTaster(inputs);
  const siteUrl = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
  const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
  const utmQuery = new URLSearchParams();
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) {
    if (utm[k]) utmQuery.set(k, String(utm[k]).slice(0, 80));
  });
  const buildUrl = siteUrl + '/build.html' + (utmQuery.toString() ? '?' + utmQuery.toString() : '');
  const tasterUrl = siteUrl + '/taster.html?data=' + encodeInputs(inputs);
  const offer = await getOffer(env).catch(() => null);
  const priceLine = offer && offer.founding
    ? 'Founding athlete price: £17 for the first 20 paid buyers (' + offer.remaining + ' left), then £27.'
    : 'Full six-week custom build: £27 one-off.';
  let lead = await getLead(env, email.toLowerCase());
  if (lead && lead.status === 'unsubscribed' && body.marketing !== true) {
    // Keep suppression unless they explicitly opt in again.
  } else if (!lead) {
    lead = { email: email.toLowerCase(), unsubscribeToken: newToken(), scheduled: [], createdAt: new Date().toISOString() };
  }
  Object.assign(lead, {
    firstName, email: email.toLowerCase(), parentEmail: parentEmail || null,
    marketing: body.marketing === true, answers, result, utm,
    position: answers.position, pain: answers.pain || 'No',
    status: lead.status === 'purchased' ? 'purchased' : 'taster_sent',
    tasterSentAt: new Date().toISOString(),
  });
  if (!lead.unsubscribeToken) lead.unsubscribeToken = newToken();
  await cancelLeadSchedule(env, lead, ['abandoned_questionnaire']);
  const leadSaved = await saveLead(env, lead).catch(() => false);
  const to = parentEmail || email;
  const emailResult = await sendEmail(env, {
    to,
    subject: 'Your free VERT LAB taster session, ' + firstName,
    html: '<p>Hi ' + escapeHtml(firstName) + ',</p><p>Your limiter is <strong>' + escapeHtml(result) + '</strong>. Your free taster session is attached as a PDF and ready to view here: <a href="' + tasterUrl + '">Open your taster session</a>.</p>' + taster.html + '<p style="text-align:center;margin:24px 0"><a href="' + buildUrl + '" style="background:#a3e635;color:#0c1206;font-weight:800;padding:15px 28px;border-radius:999px;display:inline-block;text-decoration:none">Your other 5 weeks are ready</a></p><p>' + escapeHtml(priceLine) + ' 14-day fit guarantee: if the plan does not fit you, we will rebuild it or refund you.</p><p>VERT LAB — BUILT TO ELEVATE.</p>',
    text: 'Hi ' + firstName + ',\n\nYour limiter is ' + result + '. Open your free taster session: ' + tasterUrl + '\n\n' + taster.text + '\n\nYour other 5 weeks are ready: ' + buildUrl + '\n' + priceLine + ' 14-day fit guarantee: if the plan does not fit you, we will rebuild it or refund you.\n\nVERT LAB — BUILT TO ELEVATE.',
    attachments: [{
      filename: 'VERT-LAB-Free-Taster-' + firstName.replace(/[^a-z0-9]+/gi, '-') + '.pdf',
      content: tasterPdfBase64(taster),
    }],
  });
  let scheduled = [];
  if (lead.marketing === true && lead.status !== 'purchased') {
    scheduled = await scheduleMessages(env, lead, tasterMessages(env, lead, buildUrl, tasterUrl)).catch(() => []);
  }
  return Response.json({ ok: true, result, emailSent: emailResult.sent === true, leadSaved, tasterUrl, offer, scheduled: scheduled.filter(function (x) { return x.sent; }).length });
}
function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
