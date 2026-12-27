// Launch offer: £19 for the first 20 paid buyers, then £27.
// The count comes from paid Stripe Checkout Sessions tagged
// metadata.offer = 'launch19' (legacy 'founding17' sales also count).
// Beta/free users never create a paid session, so they never count.
export const LAUNCH_CAP = 20;
export const LAUNCH_PENCE = 1900;
export const STANDARD_PENCE = 2700;

export async function getOffer(env) {
  if (!env || !env.STRIPE_SECRET_KEY) {
    return { ok: false, founding: false, basePence: STANDARD_PENCE, cap: LAUNCH_CAP, sold: null, remaining: 0, error: 'payments_not_configured' };
  }
  let sold = 0;
  let startingAfter = '';
  for (let page = 0; page < 5; page++) {
    const url = 'https://api.stripe.com/v1/checkout/sessions?limit=100' + (startingAfter ? '&starting_after=' + encodeURIComponent(startingAfter) : '');
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(data.data)) {
      return { ok: false, founding: false, basePence: STANDARD_PENCE, cap: LAUNCH_CAP, sold: null, remaining: 0, error: 'stripe_offer_check_failed' };
    }
    data.data.forEach(function (s) {
      if (s.payment_status === 'paid' && s.metadata && (s.metadata.offer === 'launch19' || s.metadata.offer === 'founding17')) sold++;
    });
    if (!data.has_more || !data.data.length) break;
    startingAfter = data.data[data.data.length - 1].id;
  }
  const remaining = Math.max(0, LAUNCH_CAP - sold);
  return {
    ok: true,
    founding: remaining > 0,
    basePence: remaining > 0 ? FOUNDING_PENCE : STANDARD_PENCE,
    standardPence: STANDARD_PENCE,
    cap: LAUNCH_CAP,
    sold,
    remaining,
  };
}
