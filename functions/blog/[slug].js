import { getArticle, esc, shell, CACHE_HEADERS } from '../lib/babylovegrowth.js';
import { STATIC_SLUGS } from '../lib/static-blog.js';

export async function onRequestGet(context) {
  const slug = context.params.slug;
  if (STATIC_SLUGS.has(slug)) {
    // Existing hand-built SEO posts stay exactly as published.
    const url = new URL(context.request.url);
    url.pathname = '/blog/' + slug + '.html';
    return context.env.ASSETS.fetch(new Request(url.toString(), context.request));
  }
  const { article, status } = await getArticle(context.env, slug);
  if (!article) {
    const body = '<div class="article-head"><h1>Article not found</h1><p>That article is not available. <a href="/blog">Back to the blog</a>.</p></div>';
    return new Response(shell('Article not found | VERT LAB', 'That VERT LAB article is not available.', 'https://vertlab.co.uk/blog', body), {
      status: status === 404 ? 404 : 502,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=300' },
    });
  }
  const canonical = 'https://vertlab.co.uk/blog/' + encodeURIComponent(article.slug || slug);
  let head = '<meta property="og:type" content="article">'
    + '<meta property="og:title" content="' + esc(article.title) + '">'
    + '<meta property="og:description" content="' + esc(article.meta_description || '') + '">'
    + '<meta property="og:url" content="' + esc(canonical) + '">'
    + (article.hero_image_url ? '<meta property="og:image" content="' + esc(article.hero_image_url) + '">' : '')
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<meta name="twitter:title" content="' + esc(article.title) + '">'
    + '<meta name="twitter:description" content="' + esc(article.meta_description || '') + '">'
    + (article.hero_image_url ? '<meta name="twitter:image" content="' + esc(article.hero_image_url) + '">' : '');
  if (!article.jsonLd) {
    head += '<script type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: article.title, description: article.meta_description || '',
      image: article.hero_image_url || undefined,
      datePublished: article.published_at, dateModified: article.updated_at, url: canonical,
    }) + '</script>';
  }
  // content_html is first-party, cleaned by BabyLoveGrowth, and already
  // contains the H1, hero image and JSON-LD. Render raw, add nothing.
  const body = '<article class="article-body">' + (article.content_html || '') + '</article>'
    + '<div class="callout"><h2>Find your limiter</h2><p>Take the free test and get a taster session built around your position, equipment and pain.</p><p><a class="btn" href="/test">Get your free taster</a></p></div>';
  return new Response(shell(article.title, article.meta_description || '', canonical, body, head, article.languageCode || 'en-GB'), { headers: CACHE_HEADERS });
}
