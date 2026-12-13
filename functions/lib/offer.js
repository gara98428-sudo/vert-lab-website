// Founding offer: £17 for the first 20 paid buyers, then £27.
// The count comes from paid Stripe Checkout Sessions tagged
// metadata.offer = 'founding17'. Beta/free users never create a paid
// founding session, so they never count toward the cap.
export const FOUNDING_CAP = 20;
export const FOUNDING_PENCE = 1700;
export const STANDARD_PENCE = 2700;

export async function getOffer(env) {
  if (!env || !env.STRIPE_SECRET_KEY) {
    return { ok: false, founding: false, basePence: STANDARD_PENCE, cap: FOUNDING_CAP, sold: null, remaining: 0, error: 'payments_not_configured' };
  }
  let sold = 0;
  let startingAfter = '';
  for (let page = 0; page < 5; page++) {
    const url = 'https://api.stripe.com/v1/checkout/sessions?limit=100' + (startingAfter ? '&starting_after=' + encodeURIComponent(startingAfter) : '');
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(data.data)) {
      return { ok: false, founding: false, basePence: STANDARD_PENCE, cap: FOUNDING_CAP, sold: null, remaining: 0, error: 'stripe_offer_check_failed' };
    }
    data.data.forEach(function (s) {
      if (s.payment_status === 'paid' && s.metadata && s.metadata.offer === 'founding17') sold++;
    });
    if (!data.has_more || !data.data.length) break;
    startingAfter = data.data[data.data.length - 1].id;
  }
  const remaining = Math.max(0, FOUNDING_CAP - sold);
  return {
    ok: true,
    founding: remaining > 0,
    basePence: remaining > 0 ? FOUNDING_PENCE : STANDARD_PENCE,
    standardPence: STANDARD_PENCE,
    cap: FOUNDING_CAP,
    sold,
    remaining,
  };
}
