// BabyLoveGrowth server client. Key stays server-side in Cloudflare env.
// KV cache: fresh 1 hour, stale copy served on API errors/rate limits.
const BASE = 'https://api.babylovegrowth.ai/api/integrations';
const HOUR = 60 * 60 * 1000;

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
async function api(env, path) {
  if (!env.BABYLOVEGROWTH_API_KEY) return { ok: false, status: 0, reason: 'not_configured' };
  const res = await fetch(BASE + path, {
    headers: { 'X-API-Key': env.BABYLOVEGROWTH_API_KEY, 'User-Agent': 'vertlab-blog/1.0' },
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data, retryAfter: res.headers.get('Retry-After') };
}
async function cached(env, key) {
  if (!env.VERTLAB_KV) return null;
  try { const raw = await env.VERTLAB_KV.get(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
async function store(env, key, value) {
  if (!env.VERTLAB_KV) return;
  try { await env.VERTLAB_KV.put(key, JSON.stringify(value)); } catch (e) {}
}

export async function listArticles(env) {
  const hit = await cached(env, 'blog:articles');
  if (hit && Date.now() - hit.fetchedAt < HOUR) return hit.articles;
  if (!env.BABYLOVEGROWTH_API_KEY) return hit ? hit.articles : [];
  const articles = [];
  let offset = 0;
  while (true) {
    const r = await api(env, '/v1/articles?limit=50&offset=' + offset);
    if (!r.ok || !Array.isArray(r.data)) {
      return hit ? hit.articles : [];
    }
    articles.push.apply(articles, r.data);
    if (r.data.length < 50) break;
    offset += 50;
    await sleep(550);
  }
  await store(env, 'blog:articles', { fetchedAt: Date.now(), articles });
  return articles;
}

export async function getArticle(env, slug) {
  const key = 'blog:article:' + slug;
  const hit = await cached(env, key);
  if (hit && Date.now() - hit.fetchedAt < HOUR) return { article: hit.article, status: 200 };
  if (!env.BABYLOVEGROWTH_API_KEY) return { article: hit ? hit.article : null, status: hit ? 200 : 404 };
  const r = await api(env, '/v1/articles/by-slug/' + encodeURIComponent(slug));
  if (r.status === 404) return { article: null, status: 404 };
  if (!r.ok || !r.data) return { article: hit ? hit.article : null, status: hit ? 200 : 502 };
  await store(env, key, { fetchedAt: Date.now(), article: r.data });
  return { article: r.data, status: 200 };
}
export function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export const CACHE_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};
export function shell(title, description, canonical, body, extraHead, lang) {
  return '<!doctype html><html lang="' + esc(lang || 'en-GB') + '"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(description) + '">'
    + '<link rel="canonical" href="' + esc(canonical) + '">' + (extraHead || '')
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#050705">'
    + '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://unpkg.com" crossorigin><link rel="stylesheet" href="/styles.css?v=20261221d"></head><body>'
    + '<header class="site"><nav class="nav"><a class="logo" href="/">VERT <span>LAB</span></a>'
    + '<div class="nav-links"><a href="/test">Free taster</a><a href="/how-to-jump-higher">Guides</a><a href="/blog">Blog</a><a href="/build">Custom build</a><a class="btn btn-quiet" href="/test">Get your free taster</a></div></nav></header>'
    + '<main><section><div class="wrap article">' + body + '</div></section></main>'
    + '<footer class="site"><div class="wrap"><div class="cols"><div><a class="logo" href="/">VERT <span>LAB</span></a><p class="muted small">BUILT TO ELEVATE.<br>Contact: support@vertlab.co.uk</p></div>'
    + '<div><strong>Product</strong><a href="/test">Free taster</a><a href="/build">Custom build</a></div>'
    + '<div><strong>Guides</strong><a href="/how-to-jump-higher">How to jump higher</a><a href="/blog">Blog</a><a href="/test">Find your limiter</a></div>'
    + '<div><strong>Help</strong><a href="/team">Teams &amp; clubs</a><a href="/results">Results</a><a href="/refund">Refund policy</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></div></div>'
    + '<p class="small muted fine">© 2026 VERT LAB. vertlab.co.uk</p></div></footer>'
    + '<script src="/main.js?v=20261221d" defer></script><script src="/ui.js?v=20261221d" defer></script><script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js" defer></script><script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/ScrollTrigger.min.js" defer></script><script src="https://unpkg.com/lenis@1.3.30/dist/lenis.min.js" defer></script><script src="/motion.js?v=20261221d" defer></script></body></html>';
}
