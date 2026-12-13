# VERT LAB SEO Plan — built 13 December 2026

Goal: rank over time for "how to jump higher" and "jump higher", plus narrower basketball jump searches. This is a long-term goal against very large competitors. No ranking is promised. Honest claims only: no guaranteed inch gains anywhere on the site.

## 1. What was done

### Technical
- [x] Unique title (under 60 characters) and meta description (under 155 characters) on every public page, each with its target keyword (table below).
- [x] Exactly one H1 on every public/indexable page, logical H2/H3 structure. (Private noindex programme/taster pages render their H1 from JavaScript for the signed-in buyer view; they are disallowed in robots.txt and carry noindex.)
- [x] All SEO content is static HTML, readable without JavaScript. The free test page now also has static explanatory content, FAQ and a noscript note; the quiz itself is unchanged.
- [x] `sitemap.xml` with 23 indexable URLs, lastmod 2026-12-13. `robots.txt` allows all, disallows /admin, /programme, /success, /cancel, /taster, and points to the sitemap. Those five pages also carry noindex meta.
- [x] Canonical tag on every page using clean URLs (https://vertlab.co.uk/how-to-jump-higher etc.).
- [x] Open Graph and Twitter card tags on every page, with branded share image `/og-image.svg` (1200x630, dark background, VERT LAB, headline, vertlab.co.uk).
- [x] No external stock images. SEO pages use original inline SVG diagrams with role="img", aria-label, title and desc. Homepage stays text-only as requested on 9 December.
- [x] No new JavaScript frameworks, fonts or CDN. Video is a click-to-load link to Instagram, not a heavy embed on page load, to protect Core Web Vitals / LCP.
- [x] Schema JSON-LD: Organization + WebSite + Product (£27 GBP, InStock, no invented ratings) + FAQPage on homepage; Product on /build; FAQPage on /test and every guide/blog page with FAQ (matching visible text); Article (publisher VERT LAB, 2026-12-13; no Person author) and BreadcrumbList on pillar, supporting and blog pages.
- [x] Internal linking hub: pillar /how-to-jump-higher links to all 10 supporting pages, blog and posts; every supporting/blog page links back to the pillar, to /test and to /build, plus at least 2 related pages. Homepage nav gained Guides/Blog and the footer gained a small Guides column; homepage otherwise unchanged and text-only.
- [x] Sources and further reading section on every pillar, supporting and blog page (3–5 linked references to published research per page, matched to the topic — e.g. tendon-loading research on knee-pain pages, youth resistance-training guidance on the teens page), plus an honest disclaimer: general training information, not medical advice. Persistent pain: see a qualified professional. Under 18s: parent/guardian involvement. The author byline and author box were removed at the user's request on 2026-12-13 and replaced with these real article sources.

### Pages built / retitled

| URL | Title | Title chars | Meta chars | Words in main |
|---|---|---:|---:|---:|
| https://vertlab.co.uk/ | Vertical Jump Training Programme | VERT LAB | 43 | 142 | 615 |
| https://vertlab.co.uk/test | Vertical Jump Test: What's Limiting You? | VERT LAB | 51 | 131 | 599 |
| https://vertlab.co.uk/build | Custom Vertical Jump Plan — £27 | VERT LAB | 42 | 142 | 227 |
| https://vertlab.co.uk/how-to-jump-higher | How to Jump Higher: Complete Guide | VERT LAB | 45 | 146 | 5,589 |
| https://vertlab.co.uk/vertical-jump-program-for-basketball | Vertical Jump Program for Basketball | VERT LAB | 47 | 149 | 1,440 |
| https://vertlab.co.uk/how-to-jump-higher-basketball | How to Jump Higher for Basketball | VERT LAB | 44 | 149 | 1,355 |
| https://vertlab.co.uk/vertical-jump-with-knee-pain | Vertical Jump With Knee Pain | VERT LAB | 39 | 148 | 1,305 |
| https://vertlab.co.uk/vertical-jump-for-teens | Vertical Jump for Teens: Safe Guide | VERT LAB | 46 | 143 | 1,193 |
| https://vertlab.co.uk/vertical-jump-no-equipment | Vertical Jump No Equipment Plan | VERT LAB | 42 | 143 | 1,198 |
| https://vertlab.co.uk/how-to-dunk-basketball | How to Dunk a Basketball | VERT LAB Guide | 41 | 128 | 1,926 |
| https://vertlab.co.uk/vertical-jump-by-position | Vertical Jump by Position | VERT LAB | 36 | 124 | 1,691 |
| https://vertlab.co.uk/how-long-to-improve-vertical-jump | How Long to Improve Your Vertical Jump | VERT LAB | 49 | 131 | 1,611 |
| https://vertlab.co.uk/what-is-a-good-vertical-jump | What Is a Good Vertical Jump? | VERT LAB | 40 | 131 | 1,543 |
| https://vertlab.co.uk/plyometric-training-for-basketball | Plyometric Training for Basketball | VERT LAB | 45 | 129 | 1,605 |
| https://vertlab.co.uk/blog | Vertical Jump Blog | VERT LAB | 29 | 134 | 473 |
| https://vertlab.co.uk/blog/how-to-increase-your-vertical-jump | How to Increase Your Vertical Jump | VERT LAB | 45 | 145 | 1,592 |
| https://vertlab.co.uk/blog/why-your-vertical-isnt-improving | Why Your Vertical Jump Isn't Improving | VERT LAB | 49 | 142 | 1,521 |
| https://vertlab.co.uk/blog/strength-vs-power-vs-mechanics | Strength vs Power vs Mechanics for Jumping | VERT LAB | 53 | 139 | 1,574 |
| https://vertlab.co.uk/blog/train-vertical-safely-with-knee-pain | Train Your Vertical Safely With Knee Pain | VERT LAB | 52 | 132 | 1,580 |
| https://vertlab.co.uk/blog/how-long-does-it-take-to-improve-your-vertical | How Long to Improve Your Vertical Jump? | VERT LAB | 50 | 145 | 1,538 |
| https://vertlab.co.uk/privacy | Privacy Notice | VERT LAB | 25 | 120 | 249 |
| https://vertlab.co.uk/terms | Terms | VERT LAB | 16 | 125 | 235 |
| https://vertlab.co.uk/refund | Refund Policy | VERT LAB | 24 | 124 | 181 |

Word counts exclude header/footer/scripts/SVG text. Pillar is 2,500+ words; every supporting page and blog post is 800+ words.

### Cannibalisation notes (overlapping topics, deliberately differentiated)
- Knee pain: /vertical-jump-with-knee-pain is the comprehensive guide (load management, swaps, red flags). /blog/train-vertical-safely-with-knee-pain is day-to-day session adjustments, story-led, and links to the guide. Do not add a third knee-pain page; update these two instead.
- How long: /how-long-to-improve-vertical-jump covers timeline expectations and factors. /blog/how-long-does-it-take-to-improve-your-vertical covers what a six-week block looks like week by week. Keep that split in future edits and internal-link anchors.
- How to jump higher: pillar /how-to-jump-higher is the complete guide; /how-to-jump-higher-basketball is basketball-specific transfer (approach, one/two-foot, second jump); /blog/how-to-increase-your-vertical-jump is a first-steps checklist. All link to the pillar as the hub.

## 2. What you must do manually

1. **Google Search Console** (search.google.com/search-console): add property `vertlab.co.uk` (Domain property). Verify with the DNS TXT record Google gives you: Cloudflare dashboard > vertlab.co.uk > DNS > Add record > TXT, name `@`, paste the value, save, then click Verify in Search Console. Do not paste verification codes into chat.
2. **Submit the sitemap**: Search Console > Sitemaps > enter `sitemap.xml` > Submit. Check it reads 23 URLs with no errors after a day or two.
3. **Request indexing** for the most important pages first: URL Inspection > paste each URL > Request indexing. Start with `/`, `/how-to-jump-higher`, `/test`, `/build`, then supporting pages over the following days (there is a daily quota).
4. **Bing Webmaster Tools** (bing.com/webmasters): add the site, import from Search Console if offered, submit the same sitemap.
5. **Google Business Profile**: assessed as **not applicable / do not create** right now. VERT LAB is an online-only brand with no public premises, public address or opening hours. Creating a local listing with a home or invented address would break Google's rules and could get the profile suspended. Only revisit this if you run real in-person training from a location you can publicly list with genuine hours, and then use that real address.
6. After deploy, share the pillar page link from Instagram/TikTok/YouTube descriptions (see backlink plan) so Google finds it through real traffic too.
7. Keep support email and legal business name placeholders resolved before scaling promotion — they are still to confirm and were not invented for SEO.

## 3. Monthly content calendar (next 3 months, one post per week)

Tie each post to a video you are already making: publish the video, then the post with the same hook, linking to /test and the pillar.

### Month 1 (mid-Dec 2026 – mid-Jan 2027): foundations
- Week 1: "Single-leg strength for jumping: split squat guide" (video: split squat form)
- Week 2: "Landing mechanics: how to land quietly" (video: landing cues)
- Week 3: "Approach jump technique: penultimate step explained" (video: approach steps)
- Week 4: "How to measure your vertical at home" (video: wall test) — link /what-is-a-good-vertical-jump

### Month 2 (mid-Jan – mid-Feb 2027): limiters in depth
- Week 1: "Pogo hops and ankle stiffness for basketball" (video: pogo progression)
- Week 2: "Two-foot vs one-foot jumping: which should you train?" (video: both take-offs)
- Week 3: "Jump training during the season without frying your legs" (video: in-season week)
- Week 4: "Sleep, food and jump performance for teen players" (video: recovery basics) — link /vertical-jump-for-teens

### Month 3 (mid-Feb – mid-Mar 2027): proof and specificity
- Week 1: "Second jump training for rebounds" (video: putback jumps)
- Week 2: "Dunk progression: rim touches to first dunk attempts" (video: rim touch ladder) — link /how-to-dunk-basketball, no timeline promises
- Week 3: "Guard vs centre jump training: what actually differs" — link /vertical-jump-by-position
- Week 4: "Six-week jump block: what I changed and what I learned" (honest process post, your own training, no invented results) — link /blog/how-long-does-it-take-to-improve-your-vertical

Rules for every post: one keyword, 800+ words, FAQ, sources and further reading section citing real published research, links to pillar + /test + /build, update sitemap lastmod, request indexing.

## 4. Backlink plan (no paid or spam links)

- **Your own channels first**: Instagram @vertlabhooops bio and reel captions, TikTok @vertlabhoops bio and video descriptions, YouTube descriptions if you post there — link the pillar page and /test, not just the homepage.
- **Free test as the linkable tool**: pitch the free limiter test, not the paid plan, to basketball forums, Discord/Reddit communities (follow each community's self-promotion rules, be a real member first), and school/club newsletters.
- **Local clubs and schools in Northampton**: Northants Thunder and Athletic Elite contacts, school PE departments — offer a free landing-mechanics session or a printable warm-up in exchange for a link from a club/school page. Only real relationships, no mass outreach.
- **Coaches**: message youth coaches you actually know with the knee-pain and teens guides as genuinely useful resources for their players.
- **Guest posts / podcasts**: small basketball training blogs and podcasts; pitch your honest angle — a Year 13 player building a custom jump system and coaching younger players — with a link to the pillar.
- **Resource pages**: search for basketball training resource lists and ask politely for inclusion where the free test fits.
- Never buy links, use link farms, or post spam comments. One real club/school/coach link is worth more than a hundred spam links and will not risk a penalty.

## 5. What to track in Google Search Console

Weekly (10 minutes):
- Performance > Queries: impressions, clicks, CTR and average position for "how to jump higher", "jump higher", "vertical jump test", "how to jump higher basketball".
- Pages: which guide/blog pages are getting impressions; improve titles/meta on pages with impressions but low CTR.
- Indexing > Pages: indexed count vs the 23 sitemap URLs; fix any "Crawled — currently not indexed" on important pages by strengthening internal links.

Monthly:
- Average position trend for the pillar page (expect months, not weeks; page 1 for "how to jump higher" is against huge established sites).
- Core Web Vitals report: keep LCP under 2.5s; if a page fails, check image/video weight first.
- Links report: new referring domains from clubs, schools, coaches and your own social profiles.
- Conversions you can see outside Search Console: free test completions and paid builds from organic landing pages, so you know which guides actually sell.

Realistic expectation: narrower searches (knee pain, teens, no equipment, by position) should move first. The pillar page is the long game — keep updating it, keep linking to it, and let the supporting pages build its authority.
