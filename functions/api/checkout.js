// POST /api/checkout — create a Stripe Checkout Session.
// The total is calculated SERVER-SIDE from the add-ons — the client total
// is display only and is never trusted. Prices are fixed here (single
// source of truth): £17 founding base for the first 20 paid buyers, then
// £27 standard, +£12 Strength, +£6 Nutrition Tracker.
import { normaliseInputs } from '../lib/programme.js';
import { getOffer } from '../lib/offer.js';
const STRENGTH_PENCE = 1200;
const NUTRITION_PENCE = 600;
const VALID_LIMITERS = ['Strength', 'Power', 'Mechanics', 'Recovery', null];
const VALID_PAINS = ['No', 'Knees', 'Ankles', 'Back', 'Other'];

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ ok: false, error: 'Payments are not configured yet.' }, { status: 503 });
  }
  let body = {};
  try { body = await request.json(); } catch (e) { return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 }); }
  const inp = normaliseInputs(body);
  if (!inp.name || inp.name === 'Player') {
    return Response.json({ ok: false, error: 'First name is required.' }, { status: 400 });
  }
  if (!VALID_LIMITERS.includes(body.limiter === undefined ? null : body.limiter) && body.limiter) {
    return Response.json({ ok: false, error: 'Invalid limiter.' }, { status: 400 });
  }
  if (body.pain !== undefined && body.pain !== null && !VALID_PAINS.includes(body.pain)) {
    return Response.json({ ok: false, error: 'Invalid pain answer.' }, { status: 400 });
  }

  const offer = await getOffer(env);
  if (!offer.ok) {
    return Response.json({ ok: false, error: 'Checkout could not verify the founding price. Please try again.' }, { status: 502 });
  }
  const total = offer.basePence + (inp.addStrength ? STRENGTH_PENCE : 0) + (inp.addNutrition ? NUTRITION_PENCE : 0);
  const siteUrl = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
  // Country of the buyer, from Cloudflare, for the admin dashboard
  // ("where from"). Stored in metadata so the webhook/admin can read it.
  const country = String(request.headers.get('cf-ipcountry') || '').trim().toUpperCase().slice(0, 2);
  // Metadata carries programme inputs in short codes so the webhook can
  // regenerate the programme. Stripe metadata values must be strings ≤500 chars.
  const metadata = {
    name: inp.name, position: inp.position, age_band: inp.ageBand,
    days: String(inp.days), equipment: inp.equipment,
    limiter: inp.limiter || '', jump_level: inp.jumpLevel,
    pain: inp.pain || 'No',
    height_cm: inp.heightCm ? String(inp.heightCm) : '', standing_reach_cm: inp.standingReachCm ? String(inp.standingReachCm) : '',
    jump_reach_cm: inp.jumpReachCm ? String(inp.jumpReachCm) : '', jump_style: inp.jumpStyle, approach_gain: inp.approachGain,
    training_history: inp.trainingHistory, strength_marker: inp.strengthMarker, ankle_mobility: inp.ankleMobility,
    landing: inp.landing, schedule: inp.schedule, goal: inp.goal,
    goals: inp.goals.slice(0, 400),
    add_strength: inp.addStrength ? '1' : '0', add_nutrition: inp.addNutrition ? '1' : '0',
    offer: offer.founding ? 'founding17' : 'standard27',
    founding_remaining_before: String(offer.remaining),
    lead_email: String(body.leadEmail || '').slice(0, 120),
    utm_source: String((body.utm && body.utm.utm_source) || '').slice(0, 80),
    utm_medium: String((body.utm && body.utm.utm_medium) || '').slice(0, 80),
    utm_campaign: String((body.utm && body.utm.utm_campaign) || '').slice(0, 80),
    utm_content: String((body.utm && body.utm.utm_content) || '').slice(0, 80),
    fbclid: String((body.utm && body.utm.fbclid) || '').slice(0, 255),
    ttclid: String((body.utm && body.utm.ttclid) || '').slice(0, 255),
    gclid: String((body.utm && body.utm.gclid) || '').slice(0, 255),
  };
  if (country) metadata.country = country;

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('success_url', siteUrl + '/success.html?session_id={CHECKOUT_SESSION_ID}');
  params.set('cancel_url', siteUrl + '/build.html');
  params.set('line_items[0][price_data][currency]', 'gbp');
  params.set('line_items[0][price_data][product_data][name]', 'VERT LAB 6-Week Custom Build' + (offer.founding ? ' — Founding Athlete' : '') + (inp.addStrength ? ' + Strength add-on' : '') + (inp.addNutrition ? ' + Nutrition Tracker' : ''));
  params.set('line_items[0][price_data][unit_amount]', String(total));
  params.set('line_items[0][quantity]', '1');
  params.set('payment_intent_data[description]', 'VERT LAB 6-week programme for ' + inp.name);
  Object.entries(metadata).forEach(([k, v]) => params.set('metadata[' + k + ']', v));

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      console.log('Stripe checkout failed', res.status, JSON.stringify(data).slice(0, 400));
      return Response.json({ ok: false, error: 'Stripe could not start checkout. Please try again.' }, { status: 502 });
    }
    return Response.json({ ok: true, url: data.url, total_pence: total, offer });
  } catch (e) {
    console.log('Stripe checkout error', String(e).slice(0, 300));
    return Response.json({ ok: false, error: 'Checkout is temporarily unavailable. Please try again.' }, { status: 502 });
  }
}
