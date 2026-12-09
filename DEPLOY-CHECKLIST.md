# VERT LAB — deploy test script

Run this in **Stripe test mode first** (test keys in Cloudflare, card `4242 4242 4242 4242`, any future expiry, any CVC). Tick each box only when you have seen it work.

## 1. Pages load

- [ ] `/` homepage loads, no broken links, pricing shows £27 / £33 / £39 / £45
- [ ] `/test.html`, `/build.html`, `/privacy.html`, `/terms.html`, `/refund.html`, `/cancel.html` all load
- [ ] Mobile: hero, quiz options and pay button usable on a phone-width screen

## 2. Quiz — one run per limiter

For each row, answer the questions to force that result and check the result shows **instantly** (even before any email arrives):

| Limiter | How to force it | Expected free fix |
|---|---|---|
| Recovery | Q6 = Knees (any other answers) | No jumping, pain-free movement only + safety line |
| Strength | Q3 = 2 days, Q4 = None, Q6 = No | Split squat 3×8 each leg, 3s lower |
| Mechanics | Q4 = Full gym, Q5 = Almost touch the rim, Q6 = No | Rapid taps 3×5, hands high |
| Power | Q4 = Full gym, Q5 = Can touch the rim, Q6 = No | Double jumps 5×2, no deep dip |

- [ ] Recovery / Strength / Mechanics / Power each show the right fix + 3-day starter
- [ ] Back button works; progress bar advances
- [ ] Under-18 age band shows the parent/guardian email field
- [ ] Result shows even if `/api/quiz` is unreachable (test by blocking it in dev tools if you can — the result must never show a save error as a blocker)
- [ ] Free-fix email arrives at the address entered (check spam)
- [ ] "Build my programme" carries answers into `/build.html` (position/days/equipment pre-filled)

## 3. Checkout — all four totals

| Add-ons | Expected total |
|---|---|
| None | £27 |
| Strength only | £39 |
| Nutrition only | £33 |
| Both | £45 |

- [ ] Each total shows live on `/build.html` and the Pay button matches it
- [ ] Stripe Checkout opens with the correct amount; pay with test card `4242…`
- [ ] Cancel from Stripe returns to `/build.html` with nothing charged

## 4. Webhook + email delivery

- [ ] After a test payment, `/success.html` says "Payment confirmed" and shows the programme link
- [ ] Buyer email arrives (usually within minutes) with the full programme inline + programme link
- [ ] Programme link (`/programme.html?data=…`) loads, prints cleanly (Print / save as PDF)
- [ ] Programme matches the answers: correct days, equipment moves, deload week 4, peak week 6, Nutrition Tracker section only when bought, Strength add-on only when bought
- [ ] Stripe Dashboard → Webhooks shows the `checkout.session.completed` event delivered with a 200

## 5. Go live

- [ ] Swap Cloudflare env vars from `sk_test_…` to `sk_live_…` and update the webhook secret
- [ ] Resend domain `vertlab.co.uk` verified; `EMAIL_FROM` uses it
- [ ] Custom domain `vertlab.co.uk` attached in Cloudflare Pages
- [ ] One real £27 test purchase (refund it afterwards) to prove live payments + email end to end
- [ ] [TO CONFIRM] items filled in: real support email, legal business name
