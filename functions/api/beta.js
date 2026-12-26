import { getLead, saveLead, newToken } from '../lib/flows.js';
import { sendEmail } from '../lib/email.js';
import { encodeInputs } from '../lib/programme.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const firstName = String(body.firstName || '').trim().slice(0, 60);
  const email = String(body.email || '').trim().toLowerCase();
  const parentEmail = String(body.parentEmail || '').trim().toLowerCase();
  const ageBand = String(body.ageBand || '');
  if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ ok: false, error: 'Add your name and a valid email.' }, { status: 400 });
  }
  if ((ageBand === '13-15' || ageBand === '16-17' || ageBand === '16-18') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
    return Response.json({ ok: false, error: 'Under 18 beta athletes need a parent/guardian email.' }, { status: 400 });
  }
  if (body.betaTerms !== true) {
    return Response.json({ ok: false, error: 'Beta terms must be accepted.' }, { status: 400 });
  }
  const answers = {
    position: body.position, ageBand, days: body.days, equipment: body.equipment,
    pain: body.pain || 'No', jumpLevel: body.jumpLevel,
  };
  const result = answers.pain !== 'No' ? 'Recovery' : (body.jumpLevel === 'Can dunk' ? 'Power' : 'Strength');
  let lead = await getLead(env, email);
  if (!lead) lead = { email, unsubscribeToken: newToken(), scheduled: [], createdAt: new Date().toISOString() };
  Object.assign(lead, {
    firstName, email, parentEmail: parentEmail || null,
    marketing: body.marketing === true, answers, result,
    position: body.position, pain: answers.pain, utm: body.utm || {},
    status: 'beta_applied',
    beta: {
      appliedAt: new Date().toISOString(),
      baselineCm: body.baselineCm || null,
      baselineVideo: String(body.baselineVideo || '').slice(0, 300),
      mediaConsent: body.mediaConsent === true,
      termsAccepted: true,
      selected: false,
    },
  });
  if (!lead.unsubscribeToken) lead.unsubscribeToken = newToken();
  const saved = await saveLead(env, lead).catch(() => false);
  const site = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
  const programmeUrl = site + '/programme.html?data=' + encodeInputs({
    name: firstName, position: body.position, ageBand, days: parseInt(body.days || '3', 10),
    equipment: body.equipment, limiter: result, jumpLevel: body.jumpLevel, pain: answers.pain,
  });
  lead.beta.programmeUrl = programmeUrl;
  await saveLead(env, lead).catch(() => false);
  const to = parentEmail || email;
  const confirmation = await sendEmail(env, {
    to,
    subject: 'VERT LAB beta application received, ' + firstName,
    html: '<p>Hi ' + firstName + ',</p><p>Beta application received. Five athletes get the full six-week custom build free in exchange for baseline test, two-week check-in, retest and honest feedback.</p><p><strong>Test protocol:</strong> same shoes, same floor, same warm-up. Standing reach, then jump reach. Best of 3. Film from the side.</p><p>If selected, we email your custom build and start date. No guaranteed inches. Persistent pain: see a physio.</p><p>VERT LAB — BUILT TO ELEVATE.</p>',
    text: 'Hi ' + firstName + ',\n\nBeta application received. Test protocol: same shoes, same floor, same warm-up. Standing reach, then jump reach. Best of 3. Film from the side.\n\nIf selected, we email your custom build and start date.\n\nVERT LAB — BUILT TO ELEVATE.',
    replyTo: env.SUPPORT_EMAIL || 'support@vertlab.co.uk',
  });
  await sendEmail(env, {
    to: env.SUPPORT_EMAIL || 'support@vertlab.co.uk',
    subject: 'New VERT LAB beta application: ' + firstName,
    text: 'Beta application\nName: ' + firstName + '\nEmail: ' + email + '\nParent: ' + (parentEmail || '-') + '\nAge: ' + ageBand + '\nPosition: ' + body.position + '\nLimiter: ' + result + '\nPain: ' + answers.pain + '\nBaseline cm: ' + (body.baselineCm || '-') + '\nVideo: ' + (body.baselineVideo || '-') + '\nMedia consent: ' + (body.mediaConsent === true) + '\nProgramme link if selected: ' + programmeUrl,
  }).catch(() => null);
  return Response.json({ ok: true, saved, emailSent: confirmation.sent === true, result });
}
