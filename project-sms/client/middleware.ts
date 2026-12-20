/**
 * Vercel Routing Middleware. Runs before the static files are served and gives every institute
 * address its own head tags, robots.txt, sitemap.xml and app manifest.
 * If the API cannot be reached the plain app is served, and the browser fills the tags in.
 */
import {
  hasOwnContent,
  instituteOrigin,
  landingSeo,
  loginSeo,
  renderHead,
  slugFromHost,
  type SeoContent,
  type SeoOrg,
} from './src/seo/instituteSeo';

export const config = { matcher: ['/', '/login', '/robots.txt', '/sitemap.xml', '/manifest.json'] };

type Institute = { org: SeoOrg; data: SeoContent } | 'missing' | 'error';

const cache = new Map<string, { until: number; value: Institute }>();

async function loadInstitute(slug: string): Promise<Institute> {
  const hit = cache.get(slug);
  if (hit && hit.until > Date.now()) return hit.value;

  let value: Institute = 'error';
  try {
    const api = (process.env.VITE_SERVER_LINK ?? '').replace(/\/$/, '');
    const res = await fetch(`${api}/landingPage`, {
      headers: { 'X-Org-Slug': slug },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404 || res.status === 403) value = 'missing';
    else if (res.ok) {
      const body = (await res.json()) as { data: SeoContent; organization: SeoOrg | null };
      if (body.organization) value = { org: body.organization, data: body.data };
    }
  } catch (err) {
    console.error('[seo] institute lookup failed:', err);
  }

  if (value !== 'error') {
    if (cache.size > 500) cache.clear();
    cache.set(slug, { until: Date.now() + 60_000, value });
  }
  return value;
}

const reply = (body: string, type: string, status = 200) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });

export default async function middleware(request: Request): Promise<Response | undefined> {
  const url = new URL(request.url);
  const slug = slugFromHost(url.host);
  if (!slug) return undefined;
  const origin = instituteOrigin(slug);

  if (url.pathname === '/robots.txt') {
    return reply(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /student\n\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain');
  }

  const institute = await loadInstitute(slug);
  if (institute === 'error') return undefined;

  if (url.pathname === '/sitemap.xml') {
    if (institute === 'missing') return reply('Not found', 'text/plain', 404);
    const changed = institute.data?.updatedAt ? `<lastmod>${new Date(institute.data.updatedAt).toISOString()}</lastmod>` : '';
    const entry = hasOwnContent(institute.data) ? `<url><loc>${origin}/</loc>${changed}</url>` : '';
    return reply(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entry}</urlset>\n`, 'application/xml');
  }

  if (url.pathname === '/manifest.json') {
    if (institute === 'missing') return undefined;
    const { title, siteName, description, icon } = landingSeo(institute.org, institute.data);
    const base = { name: siteName || title, short_name: siteName, description, start_url: '/', display: 'standalone', theme_color: '#0b2021', background_color: '#ffffff' };
    const icons = icon
      ? [{ src: icon, sizes: 'any' }]
      : [{ src: '/AppIcons/playstore.png', sizes: '512x512', type: 'image/png' }];
    return reply(JSON.stringify({ ...base, icons }), 'application/manifest+json');
  }

  const page = await fetch(new URL('/index.html', url), { headers: { cookie: request.headers.get('cookie') ?? '' } });
  if (!page.ok) return undefined;
  const html = await page.text();

  const head =
    institute === 'missing'
      ? '<title data-seo>Institute not found</title>\n<meta data-seo name="robots" content="noindex">'
      : renderHead(url.pathname === '/login' ? loginSeo(institute.org) : landingSeo(institute.org, institute.data));
  // A function, so that "$" in an institute's text is not read as a replacement pattern.
  const out = html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => head);
  return reply(out, 'text/html', institute === 'missing' ? 404 : 200);
}
