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
  return new Response('<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Unsubscribed | VERT LAB</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"></head><body><main><section><div class="wrap" style="max-width:640px"><div class="card" style="text-align:center;padding:44px 32px"><p class="eyebrow">VERT LAB</p><h1>Unsubscribed.</h1><p class="muted">You will not receive VERT LAB marketing emails. Transactional delivery emails for purchases still apply.</p><p><a class="btn secondary" href="/">Back to vertlab.co.uk</a></p></div></div></section></main></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
export async function onRequestGet(context) { return handle(context); }
export async function onRequestPost(context) { return handle(context); }
