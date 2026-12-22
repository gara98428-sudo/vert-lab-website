import { getOffer } from '../../lib/offer.js';

function equal(a, b) {
  const x = new TextEncoder().encode(String(a || '')), y = new TextEncoder().encode(String(b || ''));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
function countBy(items, fn) {
  const out = {};
  items.forEach(function (i) { const k = fn(i) || 'unknown'; out[k] = (out[k] || 0) + 1; });
  return out;
}
export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) {}
  if (!env.ADMIN_PASSWORD || !equal(body.password, env.ADMIN_PASSWORD)) {
    return Response.json({ ok: false, error: 'Incorrect password.' }, { status: 401 });
  }
  const leads = [];
  const events = {};
  if (env.VERTLAB_KV) {
    let cursor;
    do {
      const page = await env.VERTLAB_KV.list({ prefix: 'lead:', cursor, limit: 1000 });
      for (const key of page.keys) {
        try { const raw = await env.VERTLAB_KV.get(key.name); if (raw) leads.push(JSON.parse(raw)); } catch (e) {}
      }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
    let ecursor;
    do {
      const page = await env.VERTLAB_KV.list({ prefix: 'event:', cursor: ecursor, limit: 1000 });
      for (const key of page.keys) {
        const parts = key.name.split(':');
        const value = parseInt(await env.VERTLAB_KV.get(key.name) || '0', 10) || 0;
        const type = parts[2], source = parts.slice(3).join(':');
        events[type] = events[type] || { total: 0, sources: {} };
        events[type].total += value;
        events[type].sources[source] = (events[type].sources[source] || 0) + value;
      }
      ecursor = page.list_complete ? null : page.cursor;
    } while (ecursor);
  }
  let paid = [], revenuePence = 0;
  if (env.STRIPE_SECRET_KEY) {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions?limit=100', { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } });
    const data = await res.json().catch(() => ({}));
    paid = (data.data || []).filter(function (s) { return s.payment_status === 'paid'; });
    revenuePence = paid.reduce(function (sum, s) { return sum + (s.amount_total || 0); }, 0);
  }
  const offer = await getOffer(env).catch(() => null);
  const tasters = leads.filter(function (l) { return l.tasterSentAt; }).length;
  const buyers = leads.filter(function (l) { return l.status === 'purchased'; }).length;
  return Response.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    offer,
    funnel: {
      visits: (events.visit || {}).total || 0,
      questionnaireStarts: (events.questionnaire_start || {}).total || 0,
      questionnaireCompletes: (events.questionnaire_complete || {}).total || 0,
      emailCaptures: (events.email_capture || {}).total || 0,
      tasterViews: (events.taster_view || {}).total || 0,
      checkoutViews: (events.checkout_view || {}).total || 0,
      checkoutStarts: (events.checkout_start || {}).total || 0,
      testStarts: (events.test_start || {}).total || 0,
      testCompletes: (events.test_complete || {}).total || 0,
      shareClicks: (events.share_click || {}).total || 0,
      parentsViews: (events.parents_view || {}).total || 0,
      leads: leads.length, tasters, buyers,
      paidOrders: paid.length, revenuePence,
      averageOrderPence: paid.length ? Math.round(revenuePence / paid.length) : 0,
      tasterToSalePct: tasters ? Math.round(buyers / tasters * 1000) / 10 : 0,
    },
    events,
    leadStatus: countBy(leads, function (l) { return l.status; }),
    limiter: countBy(leads, function (l) { return l.result; }),
    position: countBy(leads, function (l) { return l.position; }),
    pain: countBy(leads, function (l) { return l.pain; }),
    sources: countBy(leads, function (l) { return l.utm && l.utm.utm_source; }),
    betaApplications: leads.filter(function (l) { return l.status === 'beta_applied'; }).length,
    marketingConsent: leads.filter(function (l) { return l.marketing === true; }).length,
  });
}
