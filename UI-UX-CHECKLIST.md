# VERT LAB — UI/UX ranked checklist

Checked against the actual VERT LAB code on 20 Dec 2026 (`~/workspace/vert-lab-website/`). All 40 ideas from the four screenshots are covered for VERT LAB only: **Do first / Do next / Later / Skip / Already done**.

Goal: turn Instagram/TikTok and Google visitors into free-taster leads, then into £17 founding buyers. Every animation respects `prefers-reduced-motion`, works phone-first, and never delays the funnel.

Effort: S = under an hour, M = half a day, L = a day+.

Implementation note (20 Dec 2026): Tier 1 (#1–#12) and Tier 2 (#13–#24) implemented in `ui.js` + `styles.css`, with targeted edits to `build.js` / `quiz.js` and page markup. Vanilla CSS/JS only, no frameworks or external assets. Tier 3 and the Skip list were not implemented, as instructed.

---

## Already done — do not rebuild

- [x] **Sticky header** — all pages; mobile sticky CTA exists but only on the homepage
- [x] **Total price upfront** — /build shows the live total (£17 founding / £27, +£12 Strength, +£6 Nutrition) and the pay button carries the total
- [x] **Smart defaults (partly)** — quiz answers pre-fill /build, 3 days/week pre-selected
- [x] Quiz progress bar animates between questions
- [x] Pay button disables and changes text while Stripe checkout starts

---

## Tier 1 — do first (leads and sales)

- [x] 1. **Sticky action bar beyond the homepage** (S) — /build mobile sticky bar with live total + Pay button, hides when the real pay button is on screen (IntersectionObserver), safe-area padding, body padding so nothing is covered. Guide/blog pages get a sticky "Get your free taster" bar that hides while the callout CTA is visible. Homepage sticky CTA now hides the same way.
- [x] 2. **Live preview on /build** (M) — preview panel updates instantly on days/equipment/position/jump level/limiter/pain/add-on changes and on load from quiz answers, e.g. "3 sessions a week · 30–50 minutes each · no gym needed · Built for a Strength limiter" with the week's session shape, pain swaps, deload/peak note. No result promises.
- [x] 3. **Inline validation** (S) — first name, email and parent/guardian email on the quiz gate, and first name on /build: field-level error/success tick beside the field, `aria-describedby` / `aria-invalid`, validate on blur and submit, clears as they fix it. Quiz result flow unchanged.
- [x] 4. **One primary button per page** (S) — homepage hero "Get your free taster" is the dominant primary; "Build my custom plan", pricing and closing CTAs are secondary; nav CTA is quiet on every page. Guide/blog callout taster CTA is the single primary on those pages.
- [x] 5. **Forgiving search on /blog and guides** (M) — client-side typo-tolerant search over all 35 blog cards (title + keyword data attributes, synonym map, edit-distance fuzzy match). "knee" surfaces the knee-pain guide first, "plyo" finds plyometrics. No-results state with suggestions and a taster CTA. The blog index now lists every post, not just five.
- [x] 6. **Filter reflow on /blog** (M) — topic chips (Jump technique / Training / Recovery / Basketball) with FLIP glide instead of layout jumps; combines with search; instant under reduced motion.
- [x] 7. **Total price upfront, extended** (S) — sticky bar shows "Founding price — X of 20 left · one-off" only from the existing live `/api/offer` count; otherwise honest static wording with no invented number. "One-off payment. No subscription." sits beside the pay button.
- [x] 8. **Smart defaults, extended** (S) — name, goal and add-on choices remembered in localStorage on /build return (never payment details), with a "Welcome back — your answers were saved" toast. Quiz limiter carries into the live preview wording.
- [x] 9. **Button-to-progress + checkmark draw** (S) — quiz submit and pay buttons morph to a progress spinner, then a drawn SVG tick; success page tick draws above "Your programme is on its way." Buttons disable during progress to prevent double-taps. Reduced motion shows a static tick.
- [x] 10. **Accordion glide** (S) — FAQ `<details>` animate height smoothly, one open at a time, keyboard accessible via native summary, instant under reduced motion. FAQ schema text unchanged.
- [x] 11. **Recently viewed guides** (S) — localStorage record (title + URL, max 6, no personal data); "Guides you read" strip on /blog and at the foot of guide pages, hidden when empty, with a clear-list button.
- [x] 12. **Skeleton handoff** (S) — offer line and price reserve space (`min-height` / `min-width`) so the founding price never flashes or jumps when the live count lands; blog cards reserve minimum height; skeleton sweep utility in CSS for any future async cards. Cards are static HTML, so no fake loading delay was added.

## Tier 2 — do next (polish with a purpose)

- [x] 13. **Sticky header shrink** (S) — header condenses after scrolling, logo + taster CTA remain.
- [x] 14. **Scroll reveal stagger** (S) — cards fade-rise once in sequence via IntersectionObserver; classes are JS-added so content is visible with JS off; off under reduced motion.
- [x] 15. **Underline sweep** (S) — nav underline slides between Guides / Blog / Pricing / FAQ on hover/focus and marks the active page with `aria-current`.
- [x] 16. **Spotlight border** (S) — cursor-follow glow on pricing/feature cards, `pointer: fine` desktop only.
- [x] 17. **Carousel depth** (M) — testimonials carousel using only the five real supplied reviews (Rated 4.8/5 from 5 reviews), centre card large, sides faded, prev/next buttons with labels, keyboard arrows, touch swipe, reduced-motion safe. No invented reviews or per-review stars. Applied on homepage and /results with the exact same testimonial text.
- [x] 18. **Number odometer + badge pop** (S) — total rolls when add-ons toggle; founding offer line pops when the live count updates; limiter result badge pops in. Instant under reduced motion.
- [x] 19. **Toast stack** (S) — toasts for "Answers saved — taster on its way", "Link copied", "Welcome back — your answers were saved", and clearing recently viewed; capped at 3 with older toasts shrinking; `aria-live="polite"`; auto-dismiss.
- [x] 20. **Bottom sheet spring** (M) — mobile menu and blog topic filters slide up as bottom sheets with a spring cubic-bezier settle; drag-to-dismiss on the menu sheet, close button, Esc, scrim, focus moves into the sheet and back.
- [x] 21. **Origin-aware menu** (S) — mobile menu transform-origin is set from the tapped menu button position.
- [x] 22. **Icons need labels** (S) — audited: menu button labelled "Menu", carousel controls labelled Previous/Next review, copy-link button labelled in full, search and filter controls labelled, Instagram/TikTok footer links are visible text with handles, brand-only with no personal attribution. No icon-only controls remain on public pages.
- [x] 23. **Toggle squash** (S) — add-on checkboxes are now switches with a squash-stretch thumb; native checkbox semantics, keyboard support and price logic unchanged.
- [x] 24. **Search expand** (S) — blog search input expands on focus as the shell for #5 only; no decorative search elsewhere.

## Tier 3 — later, only if a real use appears

- [ ] 25. **Floating label** — not implemented: Tier 3, and fixed labels are clearer on a checkout form.
- [ ] 26. **Delete collapse + swipe actions** — not implemented: Tier 3, no list worth swiping exists yet.
- [ ] 27. **Drag lift** — not implemented: Tier 3, only alongside #26.
- [ ] 28. **Avatar fan-out** — not implemented: Tier 3, only with real people and permission.
- [ ] 29. **Hold to confirm** — not implemented: Tier 3, no destructive account action on-site.

## Skip — wrong tool for VERT LAB

- **Address autocomplete** — Stripe Checkout collects payment details; no address form on the site. Adding one is friction, not polish.
- **OTP auto-advance** — no one-time codes anywhere in the funnel.
- **Dark mode wipe** — the site is dark by brand; there is no light mode to wipe to.
- **Magnetic button** — traffic is phones from Instagram/TikTok; a cursor effect nobody sees. Spotlight border covers desktop flair.
- **Velocity tilt** — gimmick on training content; jank risk on cheap phones.
- **Liquid heart** — no likes/favourites in the funnel.
- **Text decode** — hacker-scramble text fights the straight-talking coaching voice.

---

## Suggested order of work

1. **Conversion pack:** #1 sticky bars, #2 live preview, #3 inline validation, #7 spots-remaining.
2. **Clarity pack:** #4 one primary button, #8 smart defaults extended, #9 button-to-progress/ticks.
3. **Content pack:** #5 blog search, #6 filter reflow, #10 accordion glide, #11 recently viewed, #12 skeletons.
4. **Polish pass:** Tier 2 in order, checking on a real phone after each batch.
