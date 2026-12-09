// POST /api/admin/orders — list orders for the admin dashboard.
// Orders are read live from Stripe (no database). The admin password is
// checked against env.ADMIN_PASSWORD with a constant-time comparison.
// The password is never logged or returned, and there is no default
// password anywhere in the code or repo.
function constantTimeEqual(a, b) {
  const aBytes = new TextEncoder().encode(String(a || ''));
  const bBytes = new TextEncoder().encode(String(b || ''));
  const len = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < len; i++) diff |= (aBytes[i] || 0) ^ (bBytes[i] || 0);
  return diff === 0;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.ADMIN_PASSWORD) {
    return Response.json({ ok: false, error: 'Admin password is not set yet.' }, { status: 503 });
  }
  let body = {};
  try { body = await request.json(); } catch (e) { return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400 }); }
  if (!constantTimeEqual(body.password || '', env.ADMIN_PASSWORD)) {
    return Response.json({ ok: false, error: 'Incorrect password.' }, { status: 401 });
  }
  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ ok: false, error: 'Payments are not configured yet.' }, { status: 503 });
  }

  let data;
  try {
    // Only expand customer_details — payment_method expand was causing
    // the live function to fail with a 502. Country falls back to the
    // cf-ipcountry value stored in metadata at checkout time.
    const res = await fetch(
      'https://api.stripe.com/v1/checkout/sessions?limit=20&expand%5B%5D=data.customer_details',
      { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } }
    );
    data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.log('Admin: Stripe sessions list failed', res.status, JSON.stringify(data).slice(0, 300));
      return Response.json({ ok: false, error: 'Stripe could not list orders. Please try again.' }, { status: 502 });
    }
  } catch (e) {
    console.log('Admin: Stripe error', String(e).slice(0, 300));
    return Response.json({ ok: false, error: 'Stripe is temporarily unavailable. Please try again.' }, { status: 502 });
  }

  let orders;
  try {
  orders = (data.data || []).map(function (s) {
    const md = s.metadata || {};
    const cd = s.customer_details || {};
    const country = (cd.address && cd.address.country)
      || md.country || 'Unknown';
    return {
      id: s.id,
      created: s.created ? new Date(s.created * 1000).toISOString() : '',
      name: md.name || '',
      email: cd.email || '',
      country,
      ordered: {
        addStrength: md.add_strength === '1',
        addNutrition: md.add_nutrition === '1',
        limiter: md.limiter || '',
        days: md.days || '',
        equipment: md.equipment || '',
        position: md.position || '',
      },
      promo_code: md.promo_code || '',
      amount_total: typeof s.amount_total === 'number' ? s.amount_total : 0,
      currency: String(s.currency || 'gbp').toUpperCase(),
      payment_status: s.payment_status || '',
    };
  });
  } catch (e) {
    console.log('Admin: order parsing failed', String(e).slice(0, 300));
    return Response.json({ ok: false, error: 'Orders could not be read. Please try again.' }, { status: 502 });
  }
  return Response.json({ ok: true, orders });
}
