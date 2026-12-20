// Puts the finished page into dist/index.html so that it can be read before any script runs.
import { readFileSync, writeFileSync } from 'node:fs';
import { html, jsonLd } from '../node_modules/.prerender/prerender.js';

const file = new URL('../dist/index.html', import.meta.url);
const put = (page, mark, text) => {
  if (!page.includes(mark)) throw new Error(`${mark} is missing from index.html`);
  return page.replace(mark, () => text);
};

let page = readFileSync(file, 'utf8');
page = put(page, '<!--app-->', html);
page = put(page, '<!--json-ld-->', `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`);
writeFileSync(file, page);
console.log(`prerendered ${Math.round(page.length / 1024)} kB of HTML`);
