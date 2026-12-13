import { getLead, saveLead, newToken, scheduleMessages, abandonedQuestionnaireMessage } from '../lib/flows.js';

// Only called when the visitor entered an email and ticked marketing consent
// but has not submitted the questionnaire. Schedules one reminder.
export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || body.marketing !== true) {
    return Response.json({ ok: false }, { status: 400 });
  }
  let lead = await getLead(env, email);
  if (lead && (lead.status === 'taster_sent' || lead.status === 'purchased' || lead.status === 'unsubscribed')) {
    return Response.json({ ok: true, skipped: lead.status });
  }
  if (!lead) {
    lead = {
      email, firstName: String(body.firstName || '').trim().slice(0, 60),
      parentEmail: body.parentEmail || null, marketing: true,
      status: 'questionnaire_started', answers: body.answers || {},
      unsubscribeToken: newToken(), scheduled: [], createdAt: new Date().toISOString(),
    };
    await saveLead(env, lead);
    const site = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
    await scheduleMessages(env, lead, abandonedQuestionnaireMessage(env, lead, site + '/test.html?utm_source=email&utm_medium=abandoned_questionnaire'));
  }
  return Response.json({ ok: true });
}
