import { listArticles, esc } from './lib/babylovegrowth.js';
import { STATIC_POSTS } from './lib/static-blog.js';

const STATIC_URLS = [
  '/', '/test', '/build', '/privacy', '/terms', '/refund',
  '/how-to-jump-higher', '/vertical-jump-program-for-basketball',
  '/how-to-jump-higher-basketball', '/vertical-jump-with-knee-pain',
  '/vertical-jump-for-teens', '/vertical-jump-no-equipment',
  '/how-to-dunk-basketball', '/vertical-jump-by-position',
  '/how-long-to-improve-vertical-jump', '/what-is-a-good-vertical-jump',
  '/plyometric-training-for-basketball', '/blog', '/team', '/results', '/parents',
];
export async function onRequestGet(context) {
  const apiArticles = await listArticles(context.env).catch(() => []);
  const seen = new Set();
  const urls = [];
  STATIC_URLS.forEach(function (path) {
    seen.add(path);
    urls.push({ loc: 'https://vertlab.co.uk' + path, lastmod: '2026-12-18' });
  });
  apiArticles.concat(STATIC_POSTS).forEach(function (p) {
    const path = '/blog/' + p.slug;
    if (!p.slug || seen.has(path)) return;
    seen.add(path);
    urls.push({ loc: 'https://vertlab.co.uk' + path, lastmod: String(p.updated_at || p.published_at || '').slice(0, 10) });
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(function (u) {
      return '  <url><loc>' + esc(u.loc) + '</loc>' + (u.lastmod ? '<lastmod>' + esc(u.lastmod) + '</lastmod>' : '') + '</url>';
    }).join('\n') + '\n</urlset>\n';
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
