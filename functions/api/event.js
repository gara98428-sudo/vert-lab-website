// Anonymous funnel counters. No personal data stored.
const TYPES = ['visit', 'questionnaire_start', 'questionnaire_complete', 'email_capture', 'taster_view', 'checkout_view', 'checkout_start', 'test_start', 'test_complete', 'share_click', 'parents_view'];
export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const type = TYPES.includes(body.type) ? body.type : null;
  if (!type || !env.VERTLAB_KV) return Response.json({ ok: false }, { status: 400 });
  const source = String((body.utm && body.utm.utm_source) || 'direct').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || 'direct';
  const day = new Date().toISOString().slice(0, 10);
  const key = 'event:' + day + ':' + type + ':' + source;
  try {
    const current = parseInt(await env.VERTLAB_KV.get(key) || '0', 10) || 0;
    await env.VERTLAB_KV.put(key, String(current + 1));
  } catch (e) {}
  return Response.json({ ok: true });
}
