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
- [ ] Programme cover says the buyer's name, days a week, 30-50 min, and the purchase date; each week has "WEEK X OF 6 | FOCUS", a "This week:" line, a "WHAT WE CHANGED FOR YOU" box, session tables with Contacts (H/L) and session totals, STOP RULES, and a footer "VERT LAB | BUILT TO ELEVATE. Prepared for [Name]"
- [ ] **Personalisation check (GOAT 30p, Recovery/Knees test):** on `/build.html` set pain = Knees and limiter = Recovery, pay 30p with GOAT. The emailed programme's cover says the buyer's name/days/date; "WHAT WE CHANGED FOR YOU" mentions the knee swap (step-down and stick, 20 cm), jump volume reduced by about a third, and box height capped at 20 cm; there is **no drop jump anywhere** in the Recovery weeks; the changed rows are highlighted.
- [ ] **Interactive log check:** open the programme link, fill in a session log (date, box height/load, quality, notes, tick Done), reload the page — the log is still there. Print → Save as PDF and confirm the filled log values appear in the PDF. "Clear my log" wipes it.
- [ ] Stripe Dashboard → Webhooks shows the `checkout.session.completed` event delivered with a 200

## 6. Admin + GOAT test code

### Admin
- [ ] `ADMIN_PASSWORD` is set in Cloudflare Pages → Production env vars (`secret_text`), then redeploy so it takes effect
- [ ] Go to `/admin.html` — the sign-in form shows, and the page is not linked from the nav/footer
- [ ] Sign in with the wrong password: sign-in fails with an error, no orders shown
- [ ] Sign in with the right password: dashboard loads; with no orders it shows "No orders yet."
- [ ] If `ADMIN_PASSWORD` is not set, sign-in says the admin password is not set yet (check this by removing it only in a test deploy, then restore it)

### GOAT — everything 30p
- [ ] On `/build.html`, enter the test code in the Discount code field: total shows £0.30 and the Pay button shows "Pay £0.30"
- [ ] Enter a wrong code: checkout is rejected with "That code is not recognised." and nothing is charged
- [ ] With the test code, Stripe Checkout opens showing £0.30 — pay with a real card for 30p (live keys) or test card `4242…` (test keys)
- [ ] Programme email arrives with the full programme, exactly like a normal order
- [ ] The order appears in `/admin.html` with promo code GOAT, total £0.30, payment status `paid`, and a country (e.g. GB)
- [ ] Without the code, totals are back to £27 / £33 / £39 / £45

## 7. Go live

- [ ] Swap Cloudflare env vars from `sk_test_…` to `sk_live_…` and update the webhook secret
- [ ] Resend domain `vertlab.co.uk` verified; `EMAIL_FROM` uses it
- [ ] Custom domain `vertlab.co.uk` attached in Cloudflare Pages
- [ ] One real £27 test purchase (refund it afterwards) to prove live payments + email end to end
- [ ] Remove/disable the GOAT test code in `functions/api/checkout.js` and the discount-code field in `build.html` before promoting the site widely, then redeploy
- [ ] [TO CONFIRM] items filled in: real support email, legal business name
