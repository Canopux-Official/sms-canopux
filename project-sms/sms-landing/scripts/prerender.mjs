import { readFileSync, writeFileSync } from 'node:fs';
import { pages } from '../node_modules/.prerender/prerender.js';

const dist = new URL('../dist/', import.meta.url);
const template = readFileSync(new URL('index.html', dist), 'utf8');
const origin = 'https://vidyorbit.canopux.org';
const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const put = (page, mark, text) => {
  if (!(mark instanceof RegExp ? mark.test(page) : page.includes(mark))) throw new Error(`${mark} is missing from index.html`);
  return page.replace(mark, () => text);
};

for (const { path, title, description, html, jsonLd } of pages) {
  const url = `${origin}${path}`;
  let page = template;
  page = put(page, /<title>.*?<\/title>/, `<title>${attr(title)}</title>`);
  page = put(page, /<meta name="description"[^>]*>/, `<meta name="description" content="${attr(description)}" />`);
  page = put(page, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  page = put(page, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  if (path !== '/') {
    page = put(page, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${attr(title)}" />`);
    page = put(page, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${attr(description)}" />`);
  }
  page = put(page, '<!--app-->', html);
  page = put(page, '<!--json-ld-->', `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`);
  writeFileSync(new URL(path === '/' ? 'index.html' : `${path.slice(1)}.html`, dist), page);
  console.log(`prerendered ${path} ${Math.round(page.length / 1024)} kB`);
}

const urls = pages.map(({ path }) => `  <url><loc>${origin}${path}</loc></url>`).join('\n');
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
