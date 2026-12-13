import { getLead, saveLead, cancelLeadSchedule } from '../lib/flows.js';

async function handle(context) {
  const url = new URL(context.request.url);
  const email = url.searchParams.get('email') || '';
  const token = url.searchParams.get('token') || '';
  const lead = await getLead(context.env, email);
  if (!lead || !token || lead.unsubscribeToken !== token) {
    return new Response('Unsubscribe link could not be verified.', { status: 400, headers: { 'Content-Type': 'text/plain' } });
  }
  lead.marketing = false;
  lead.status = 'unsubscribed';
  await cancelLeadSchedule(context.env, lead, null);
  await saveLead(context.env, lead);
  return new Response('<!doctype html><title>Unsubscribed | VERT LAB</title><body style="background:#0a0f0a;color:#f2f5f0;font-family:Arial;padding:40px"><h1>Unsubscribed.</h1><p>You will not receive VERT LAB marketing emails. Transactional delivery emails for purchases still apply.</p><p><a style="color:#a3e635" href="/">vertlab.co.uk</a></p></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
export async function onRequestGet(context) { return handle(context); }
export async function onRequestPost(context) { return handle(context); }
