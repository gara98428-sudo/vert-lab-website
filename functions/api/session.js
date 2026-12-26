// GET /api/session?session_id=... — confirm a Stripe payment server-side
// before the success page shows the programme link. The URL alone is
// never trusted: we retrieve the session from Stripe and check
// payment_status === 'paid', then return the encoded programme inputs.
import { encodeInputs } from '../lib/programme.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const sessionId = new URL(request.url).searchParams.get('session_id') || '';
  if (!sessionId || !env.STRIPE_SECRET_KEY) {
    return Response.json({ ok: false, paid: false }, { status: 400 });
  }
  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sessionId), {
      headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY },
    });
    const s = await res.json().catch(() => ({}));
    if (!res.ok || s.payment_status !== 'paid') {
      return Response.json({ ok: true, paid: false });
    }
    const md = s.metadata || {};
    const inputs = {
      name: md.name || 'Player', position: md.position, ageBand: md.age_band,
      days: parseInt(md.days || '3', 10), equipment: md.equipment,
      limiter: md.limiter || null, jumpLevel: md.jump_level, goals: md.goals || '',
      addStrength: md.add_strength === '1', addNutrition: md.add_nutrition === '1',
      pain: md.pain || 'No',
      date: s.created ? new Date(s.created * 1000).toISOString().slice(0, 10) : undefined,
    };
    const name = (s.customer_details && s.customer_details.name) || md.name || '';
    return Response.json({ ok: true, paid: true, name, programmeData: encodeInputs(inputs), amountTotal: s.amount_total || null, currency: (s.currency || 'gbp').toUpperCase() });
  } catch (e) {
    console.log('Session check error', String(e).slice(0, 200));
    return Response.json({ ok: false, paid: false }, { status: 502 });
  }
}
