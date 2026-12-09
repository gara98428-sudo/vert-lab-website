# VERT LAB — website

A clean replacement for the broken Lovable site. Plain HTML/CSS/JS + Cloudflare Pages Functions. **No Lovable, no database, no build step.** Push to GitHub, connect Cloudflare Pages to the repo, and the chain is:

**GitHub → Cloudflare Pages → vertlab.co.uk**

## What it does

- **Homepage** (`index.html`) — hero, what you get, how it works, pricing (£27 + add-ons), FAQ, footer with contact placeholder, honest refund wording.
- **Free test** (`test.html` + `quiz.js`) — 6 questions, one per screen, progress bar, back button, email gate (first name + email; parent/guardian email if under 18; unticked marketing box). Result shown **instantly, client-side**.
- **Builder** (`build.html` + `build.js`) — pre-fills from quiz answers, add-on tick-boxes with live totals (£27 / £33 / £39 / £45), starts Stripe Checkout.
- **Programme** — generated deterministically from the buyer's answers (`functions/lib/programme.js`), in the sample personalised-plan format: cover (VERT LAB, BUILT TO ELEVATE., VERTICAL JUMP SYSTEM, PREPARED FOR [NAME], days | 30-50 min | Built from your answers | purchase date), per week "WEEK X OF 6 | FOCUS", a "This week:" line, a "WHAT WE CHANGED FOR YOU" box personalised from the buyer's own answers (pain swaps, volume, box cap, equipment, age, days, limiter — never inventing a pain not reported), session tables (Exercise | Sets x reps | Rest | Contacts H/L | Coaching focus, with session H+L totals and highlighted changed rows), STOP RULES tailored to the pain reported, and a footer on each week. Pain adaptations are applied in the exercise lists themselves, not just in the text: e.g. a knees programme has no drop jumps or maximal reactive jumps — step-down and stick (20 cm) instead, with jump volume cut by about a third. 6 weeks, deload week 4, peak week 6, Nutrition Tracker section if bought, Strength add-on sessions if bought. No gym required; equipment-adapted.
- **Interactive session log** — on `programme.html` (new `programme-log.js`), every session has a log: Date, Box height / load, Quality (1-5), Notes, and a Done checkbox. Every change saves to `localStorage` on the buyer's device, keyed by programme, so it survives reloads and works offline in the browser; a "Clear my log" button wipes it. A prominent "Print / Save as PDF" button prints the programme with the filled-in log values (print CSS renders inputs as plain text). **Email cannot be interactive** (email clients strip JS), so the emailed programme is static HTML plus a clear link: "View your interactive programme and log it here".
- **Payments** — Stripe Checkout via `functions/api/checkout.js` (total calculated server-side, never trusted from the client). Webhook `functions/api/stripe-webhook.js` verifies the Stripe signature (Web Crypto HMAC-SHA256), regenerates the programme from session metadata, and emails it via Resend.
- **Success page** — confirms payment server-side via `functions/api/session.js` before showing the programme link. Never trusts the URL alone.

## Why /test no longer breaks

The old bug: the result depended on a server save (missing backend/env keys on Cloudflare), so a failed save blocked the result with "We couldn't save that just now."

This site fixes it three ways:

1. **The result is computed client-side** (`quiz.js` `score()`) and shown instantly.
2. **The save is best-effort, fire-and-forget** (`POST /api/quiz`): it always returns 200 even if KV or Resend fails, and the client retries once silently in the background. It never blocks the result and never shows a save error as a blocker.
3. **There is no database to be missing.** The programme is generated deterministically from the buyer's answers — the same inputs always give the same programme — so the webhook can regenerate it from Stripe metadata alone. KV is optional (leads only).

## Quiz scoring — DRAFT [TO CONFIRM]

In `quiz.js` `score()`:

- Any pain answer other than "No" → **Recovery** (always).
- Else, equipment "None" + days ≤ 3 → **Strength**.
- Else, jump level "Almost touch the rim" or "Can touch the wall" → **Mechanics**.
- Else → **Power**.

These rules are a draft for the user to approve. Change them in `quiz.js` only (the result types and free fixes live there too).

Free fixes: Strength — split squat 3×8 each leg, 3s lower · Power — double jumps 5×2, no deep dip · Mechanics — rapid taps 3×5, hands high · Recovery — no jumping, pain-free movement only + "This isn't a diagnosis… see a qualified professional."

## Launch checklist

1. **GitHub** — create a repo (e.g. `vert-lab-website`), push this folder:
   ```bash
   git init && git add . && git commit -m "VERT LAB website"
   git branch -M main && git remote add origin <your-repo-url> && git push -u origin main
   ```
2. **Cloudflare Pages** — Pages → Create → Connect to Git → pick the repo. Production branch: `main`. **Build command: (leave empty)**. **Output directory: `.`** (repo root).
3. **Environment variables** — Cloudflare Pages → Settings → Environment variables → **Production**. Add all 8:
   | Variable | Value |
   |---|---|
   | `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_…` for live, `sk_test_…` for testing) |
   | `STRIPE_WEBHOOK_SECRET` | From step 4 (`whsec_…`) |
   | `STRIPE_PUBLISHABLE_KEY` | Publishable key (kept for future use; checkout is server-side) |
   | `RESEND_API_KEY` | Resend API key (`re_…`) |
   | `EMAIL_FROM` | e.g. `VERT LAB <hello@vertlab.co.uk>` — must be a verified Resend sender/domain |
   | `SUPPORT_EMAIL` | Real support inbox (currently placeholder `support@vertlab.co.uk` — **[TO CONFIRM]**) |
   | `SITE_URL` | `https://vertlab.co.uk` |
   | `ADMIN_PASSWORD` | Strong admin password, `secret_text` — see "Admin + test code" below. No default; if it is not set, `/admin.html` says so. |
4. **Stripe webhook** — Stripe Dashboard → Developers → Webhooks → Add endpoint: `https://vertlab.co.uk/api/stripe-webhook`, event: `checkout.session.completed`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
5. **Resend domain** — Resend → Domains → verify `vertlab.co.uk` (DNS records) so `EMAIL_FROM` can send. Until verified, use Resend's onboarding sender for testing only.
6. **Test in Stripe test mode first** — use `sk_test_…` keys and card `4242 4242 4242 4242`, any future date, any CVC. Run the full script in `DEPLOY-CHECKLIST.md`. Only then swap to live keys.
7. **Custom domain** — Cloudflare Pages → Custom domains → add `vertlab.co.uk` (and `www` if wanted). Point DNS at Cloudflare as instructed there.

## Admin + test code

**Admin dashboard** — `https://vertlab.co.uk/admin.html` (not linked from the site nav or footer, `noindex`):

(a) Set `ADMIN_PASSWORD` in Cloudflare Pages → Settings → Environment variables → **Production**, as `secret_text`. Use a strong password only you know — do not use the test code below, your Stripe key, or anything guessable. There is no default password in the code or repo, and if it is not set the admin page says so.
(b) Go to `https://vertlab.co.uk/admin.html` and sign in with that password. The password is kept only in the page's memory for that session (never in `localStorage`) and is sent on every orders request; Sign out clears it and reloads the page.
(c) The dashboard lists orders read live from Stripe — date, name, email, country (where they ordered from), what they ordered (programme + add-ons, limiter, days/week, equipment, position), promo code, total paid and payment status — plus a count and total revenue from paid orders only. A checkout session that was abandoned shows as unpaid/open. No orders are stored on this site; if Stripe returns no sessions it shows "No orders yet."

**Test code — everything 30p:** enter the code `GOAT` in the "Discount code (optional)" field on `/build` and the total shows £0.30, Stripe Checkout shows £0.30, and paying with a real card costs 30p. The total is recalculated server-side in `functions/api/checkout.js` (30 pence is Stripe's GBP minimum), the order is stored in Stripe metadata as `promo_code=GOAT`, and the webhook still generates and emails the programme exactly like a normal order. A wrong code is rejected with "That code is not recognised."

⚠️ **WARNING — remove the test code before a big public launch.** Anyone who knows `GOAT` pays 30p for the full programme. To disable it, remove the test-code branch from `functions/api/checkout.js` (the `GOAT` check and the 30p total) and remove the discount-code field from `build.html`, then redeploy.

## Local development

```bash
# Static preview (no functions):
python3 -m http.server 8000   # then open http://localhost:8000

# Full preview with Functions (needs wrangler, optional):
npx wrangler pages dev . --port 8788
cp .dev.vars.example .dev.vars   # fill in TEST keys first; never commit .dev.vars
```

## File map

```
index.html  test.html  build.html  success.html  cancel.html
programme.html  privacy.html  terms.html  refund.html
admin.html  admin.js  # admin dashboard (noindex, not linked from nav/footer)
programme-log.js  # interactive session log on programme.html (localStorage)
styles.css  main.js  quiz.js  build.js  site-config.json
wrangler.toml  .gitignore  .dev.vars.example
functions/
  lib/programme.js   # programme generator + encode/decode inputs
  lib/email.js       # Resend helper (never throws)
  api/quiz.js        # best-effort lead save + free-fix email, always 200
  api/checkout.js    # Stripe Checkout Session, server-side total (+ GOAT test code), pain + country in metadata
  api/stripe-webhook.js  # signature verify + programme email (pain + purchase date from session)
  api/programme.js   # GET ?data= → programme HTML
  api/session.js     # GET ?session_id= → confirm payment (pain + purchase date from session)
  api/admin/orders.js  # POST {password} → orders read live from Stripe
```

## [TO CONFIRM] — still needed from the user before launch

- **Support email** — currently placeholder `support@vertlab.co.uk` in `site-config.json` and every page footer/legal page.
- **Legal business name** — `LEGAL NAME [TO CONFIRM]` in `site-config.json` and legal pages.
- **Founder name / credentials** — not on the site at all (no about section invents them).
- **Quiz scoring rules** — draft above, awaiting approval.
- **Testimonials / results** — none invented; add real ones only when supplied.
- **Day 2 "did it arrive?" email** — built in `stripe-webhook.js` via Resend `scheduled_at`, 2 days after payment.

## No secrets in this repo

Keys live only in Cloudflare env vars (Production) and `.dev.vars` locally (gitignored). Nothing in this repo calls live Stripe/Resend without keys configured.
