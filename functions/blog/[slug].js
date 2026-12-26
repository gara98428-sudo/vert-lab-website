import { getArticle, esc, shell, CACHE_HEADERS } from '../lib/babylovegrowth.js';
import { STATIC_SLUGS } from '../lib/static-blog.js';

// SEO <title> overrides for BabyLoveGrowth articles whose supplied title
// exceeds 60 chars. Only the head title/OG/Twitter title change; the raw
// content_html (including its H1 and JSON-LD) and canonical are untouched.
const SEO_TITLE_OVERRIDES = {
  'low-impact-plyometrics': 'Low-Impact Plyometrics for Sore Knees | VERT LAB',
};

export async function onRequestGet(context) {
  const slug = context.params.slug;
  if (STATIC_SLUGS.has(slug)) {
    // Existing hand-built SEO posts stay exactly as published.
    return context.next();
  }
  const { article, status } = await getArticle(context.env, slug);
  if (!article) {
    const body = '<div class="notfound"><p class="eyebrow">404 · VERT LAB</p><h1>Off the court.</h1><p class="lede">That article is not available.</p><div class="hero-actions"><a class="btn btn-primary" href="/test">Get your free 7-Day Fix</a> <a class="btn secondary" href="/blog">Back to the blog</a></div></div>';
    return new Response(shell('Article not found | VERT LAB', 'That VERT LAB article is not available.', 'https://vertlab.co.uk/blog', body), {
      status: status === 404 ? 404 : 502,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=300' },
    });
  }
  const seoTitle = SEO_TITLE_OVERRIDES[article.slug || slug] || article.title;
  let metaDesc = article.meta_description || '';
  if (metaDesc.length > 155) metaDesc = metaDesc.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  const canonical = 'https://vertlab.co.uk/blog/' + encodeURIComponent(article.slug || slug);
  let head = '<meta property="og:type" content="article">'
    + '<meta property="og:title" content="' + esc(seoTitle) + '">'
    + '<meta property="og:description" content="' + esc(metaDesc) + '">'
    + '<meta property="og:url" content="' + esc(canonical) + '">'
    + (article.hero_image_url ? '<meta property="og:image" content="' + esc(article.hero_image_url) + '">' : '')
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<meta name="twitter:title" content="' + esc(seoTitle) + '">'
    + '<meta name="twitter:description" content="' + esc(metaDesc) + '">'
    + (article.hero_image_url ? '<meta name="twitter:image" content="' + esc(article.hero_image_url) + '">' : '');
  const orgSchema = { '@type': 'Organization', name: 'VERT LAB', url: 'https://vertlab.co.uk/' };
  if (!article.jsonLd) {
    head += '<script type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: article.title, description: metaDesc,
      image: article.hero_image_url || undefined,
      datePublished: article.published_at, dateModified: article.updated_at, url: canonical,
      mainEntityOfPage: canonical,
      author: orgSchema,
      publisher: orgSchema,
    }) + '</script>';
  }
  // content_html is first-party and already contains the H1, hero image and
  // JSON-LD. Enrich that JSON-LD (brand author/publisher, description,
  // image, dates) and give images alt text + dimensions; nothing else changes.
  let content = article.content_html || '';
  content = content.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, function (m, json) {
    try {
      const data = JSON.parse(json);
      const items = Array.isArray(data) ? data : [data];
      items.forEach(function (d) {
        if (d && (d['@type'] === 'Article' || d['@type'] === 'BlogPosting')) {
          d.author = orgSchema;
          d.publisher = orgSchema;
          if (!d.description && article.meta_description) d.description = article.meta_description;
          if (d.image && typeof d.image === 'object' && d.image.url) d.image = d.image.url;
          if (!d.image && article.hero_image_url) d.image = article.hero_image_url;
          if (d.mainEntityOfPage && typeof d.mainEntityOfPage === 'object' && d.mainEntityOfPage['@id']) d.mainEntityOfPage = d.mainEntityOfPage['@id'];
          if (!d.mainEntityOfPage) d.mainEntityOfPage = canonical;
          if (!d.dateModified && (article.updated_at || d.datePublished)) d.dateModified = article.updated_at || d.datePublished;
          if (!d.datePublished && article.published_at) d.datePublished = article.published_at;
        }
      });
      return '<script type="application/ld+json">' + JSON.stringify(data) + '<\/script>';
    } catch (e) { return m; }
  });
  // Credit links in supplied article HTML point off-site with followed
  // anchor text; keep the words, drop the link.
  content = content.replace(/<a[^>]*href="https?:\/\/[^\"]*babylovegrowth\.ai[^\"]*"[^>]*>([\s\S]*?)<\/a>/gi, '$1');
  content = content.replace(/<img(?![^>]*\balt=)/g, '<img alt="' + esc(article.title || 'VERT LAB article') + '"');
  content = content.replace(/<img(?![^>]*\bwidth=)/g, '<img width="1200" height="675" loading="lazy"');
  content = content.replace(/href="\/(index)\.html"/g, 'href="/"')
    .replace(/href="\/?([a-z0-9\-\/]+)\.html(\?[^"]*)?"/g, function (m, p, q) { return 'href="/' + p + (q || '') + '"'; });
  const body = '<article class="article-body">' + content + '</article>'
    + '<div class="callout"><h2>Find your limiter</h2><p>Take the free test and get a free 7-Day Limiter Fix built around your position, equipment and pain.</p><p><a class="btn" href="/test">Get your free 7-Day Fix</a></p></div>';
  return new Response(shell(seoTitle, metaDesc, canonical, body, head, article.languageCode || 'en-GB'), { headers: CACHE_HEADERS });
}
