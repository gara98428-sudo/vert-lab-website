import { listArticles, esc, shell, CACHE_HEADERS } from './lib/babylovegrowth.js';
import { STATIC_POSTS } from './lib/static-blog.js';

export async function onRequestGet(context) {
  const apiArticles = await listArticles(context.env).catch(() => []);
  const seen = new Set();
  const posts = apiArticles.concat(STATIC_POSTS).filter(function (p) {
    if (!p.slug || seen.has(p.slug)) return false;
    seen.add(p.slug); return true;
  }).sort(function (a, b) { return String(b.published_at || '').localeCompare(String(a.published_at || '')); });
  function topicFor(p) {
    const s = String((p.slug || '') + ' ' + (p.title || '')).toLowerCase();
    if (/knee|pain|recovery|sleep|nutrition|protein|plateau|not-improving|isnt-improving|fatigue|sore/.test(s)) return 'recovery';
    if (/basketball|dunk|position|guard|forward|centre|center|game/.test(s)) return 'basketball';
    if (/technique|form|approach|one-foot|two-foot|mechanics|arm|landing|measure|jump-form/.test(s)) return 'technique';
    return 'training';
  }
  const cards = posts.length ? posts.map(function (p) {
    const date = p.published_at ? new Date(p.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const keywords = String((p.title || '') + ' ' + String(p.slug || '').replace(/-/g, ' ') + ' ' + (p.meta_description || p.excerpt || '')).toLowerCase();
    return '<article class="card spotlight" data-effect="SpotlightCard AnimatedList" data-topic="' + topicFor(p) + '" data-title="' + esc(String(p.title || '').toLowerCase()) + '" data-keywords="' + esc(keywords) + '">'
      + (p.hero_image_url ? '<img src="' + esc(p.hero_image_url) + '" alt="' + esc(p.title) + '" width="1200" height="675" loading="lazy" style="max-width:100%;height:auto;border-radius:18px">' : '')
      + (date ? '<p class="small muted"><time datetime="' + esc(p.published_at) + '">' + esc(date) + '</time></p>' : '')
      + '<h2><a href="/blog/' + encodeURIComponent(p.slug) + '">' + esc(p.title) + '</a></h2>'
      + '<p>' + esc(p.meta_description || p.excerpt || '') + '</p></article>';
  }).join('') : '<div class="card"><h2>No articles yet</h2><p>New VERT LAB articles will appear here soon.</p></div>';
  const body = '<div class="article-head"><p class="eyebrow">VERT LAB · BUILT TO ELEVATE.</p><h1>Vertical jump blog</h1>'
    + '<p class="lede">Practical, honest notes on jumping higher for basketball — strength, power, mechanics, knee pain and plateaus. No guaranteed inches.</p></div>'
    + '<div class="blog-tools"><div class="search-wrap"><label for="guideSearch">Search guides</label>'
    + '<input type="search" id="guideSearch" name="guideSearch" placeholder="Try knee pain, dunk, plyo…" autocomplete="off" aria-describedby="searchCount">'
    + '<p class="small muted" id="searchCount" aria-live="polite"></p></div>'
    + '<button type="button" class="btn secondary btn-small" id="filterToggle" aria-expanded="false" aria-controls="filterBar">Filter by topic</button>'
    + '<div class="filter-bar" id="filterBar" role="group" aria-label="Filter guides by topic">'
    + '<button type="button" class="filter-chip chip-active" data-topic="all" aria-pressed="true">All guides</button>'
    + '<button type="button" class="filter-chip" data-topic="technique" aria-pressed="false">Jump technique</button>'
    + '<button type="button" class="filter-chip" data-topic="training" aria-pressed="false">Training</button>'
    + '<button type="button" class="filter-chip" data-topic="recovery" aria-pressed="false">Recovery</button>'
    + '<button type="button" class="filter-chip" data-topic="basketball" aria-pressed="false">Basketball</button>'
    + '</div></div>'
    + '<div class="no-results" id="noResults" hidden><h2>No guides matched that search</h2>'
    + '<p class="muted">Try a shorter word — for example “knee”, “dunk” or “plyo” — or clear the topic filter. Not sure what you need? Find your limiter first.</p>'
    + '<p><a class="btn btn-primary" href="/test">Get your free taster</a></p></div>'
    + '<div class="post-list">' + cards + '</div>'
    + '<div class="callout"><h2>Not sure where to start?</h2><p>Take the <a href="/test">free test</a> to find your limiter and get a free taster session.</p><p><a class="btn" href="/test">Get your free taster</a></p></div>';
  const head = '<meta property="og:type" content="website"><meta property="og:site_name" content="VERT LAB">'
    + '<meta property="og:title" content="Vertical Jump Training Blog & Guides | VERT LAB">'
    + '<meta property="og:description" content="Practical vertical jump training for basketball players 13+: strength, power, mechanics, knee pain and plateaus. No guaranteed inches.">'
    + '<meta property="og:url" content="https://vertlab.co.uk/blog"><meta property="og:image" content="https://vertlab.co.uk/og-image.png">'
    + '<meta name="twitter:card" content="summary_large_image">';
  return new Response(shell('Vertical Jump Training Blog & Guides | VERT LAB', 'Practical vertical jump training for basketball players 13+: strength, power, mechanics, knee pain and plateaus. No guaranteed inches.', 'https://vertlab.co.uk/blog', body, head), { headers: CACHE_HEADERS });
}
