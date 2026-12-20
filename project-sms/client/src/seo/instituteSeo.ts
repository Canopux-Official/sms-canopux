/**
 * Search and sharing details for one institute's public website.
 *
 * Used twice: by middleware.ts, so that crawlers and WhatsApp previews get finished tags without
 * running the app, and by components/SEO.tsx in the browser. Keep this file free of DOM and React.
 */

/** Institutes live at <slug>.INSTITUTE_DOMAIN. The server and master admin have their own copy. */
export const INSTITUTE_DOMAIN = 'vidyorbit.canopux.org';
/** Addresses used before the move. They still open, and point Google to the new address. */
const OLD_DOMAIN = 'sms.canopux.org';

export interface SeoOrg {
  name: string;
  slug: string;
  branding?: { logoUrl?: string; faviconUrl?: string };
}

export interface SeoContent {
  seo?: { title?: string; description?: string };
  hero?: { heading?: unknown; subheading?: string; image?: string };
  courses?: { title?: string }[];
  faculty?: unknown[];
  results?: unknown[];
  faqs?: unknown[];
  footer?: {
    phones?: string[];
    email?: string;
    address?: string;
    socialLinks?: object;
  };
  updatedAt?: string;
}

export interface Seo {
  title: string;
  description: string;
  siteName: string;
  url: string;
  index: boolean;
  image?: string;
  icon?: string;
  jsonLd?: object;
}

/** Returns '' when the host is not an institute address. */
export function slugFromHost(host: string): string {
  const name = host.toLowerCase().split(':')[0];
  for (const domain of [INSTITUTE_DOMAIN, OLD_DOMAIN]) {
    if (name.endsWith(`.${domain}`)) {
      const slug = name.slice(0, -domain.length - 1);
      return slug.includes('.') ? '' : slug;
    }
  }
  return '';
}

export const instituteOrigin = (slug: string) => `https://${slug}.${INSTITUTE_DOMAIN}`;

const clean = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const webUrl = (value: unknown) => (/^https?:\/\//i.test(clean(value)) ? clean(value) : undefined);

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,.;:|]+$/, '')}…`;
}

/** A page with nothing but its name looks the same for every institute, so it stays out of Google. */
export function hasOwnContent(data?: SeoContent | null): boolean {
  return Boolean(
    data &&
      (clean(data.hero?.heading) ||
        clean(data.hero?.subheading) ||
        data.courses?.length ||
        data.faculty?.length ||
        data.results?.length ||
        data.faqs?.length),
  );
}

export function landingSeo(org: SeoOrg, data?: SeoContent | null): Seo {
  const name = clean(org.name);
  const url = `${instituteOrigin(org.slug)}/`;
  const courses = (data?.courses ?? []).map((c) => clean(c.title)).filter(Boolean);
  const address = clean(data?.footer?.address);
  const phone = (data?.footer?.phones ?? []).map(clean).find(Boolean);
  const heading = clean(data?.hero?.heading);

  const courseList = courses.slice(0, 3).join(', ');
  const topic = courseList && courseList.length <= 45 ? `${courseList} Coaching` : heading || 'Coaching Institute';
  const title = clean(data?.seo?.title) || `${name} | ${shorten(topic, 50)}`;

  const facts = [
    `${name} is a coaching institute${address ? ` at ${address}` : ''}.`,
    courseList && `Courses: ${courseList}.`,
    phone && `Call ${phone}.`,
  ].filter(Boolean);
  const about = clean(data?.hero?.subheading);
  const described = about ? (about.includes(name) ? about : `${name}: ${about}`) : facts.join(' ');
  const description = shorten(clean(data?.seo?.description) || described, 160);

  const logo = webUrl(org.branding?.logoUrl);
  const image = webUrl(data?.hero?.image) ?? logo;
  const sameAs = Object.values(data?.footer?.socialLinks ?? {}).map(webUrl).filter(Boolean);

  return {
    title,
    description,
    siteName: name,
    url,
    image,
    icon: webUrl(org.branding?.faviconUrl) ?? logo,
    index: hasOwnContent(data),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${url}#website`, name, url, publisher: { '@id': `${url}#institute` } },
        {
          '@type': 'EducationalOrganization',
          '@id': `${url}#institute`,
          name,
          url,
          description,
          logo,
          image,
          address: address || undefined,
          telephone: phone,
          email: clean(data?.footer?.email) || undefined,
          sameAs: sameAs.length ? sameAs : undefined,
        },
      ],
    },
  };
}

/** Login pages are the same everywhere, so they are never listed. */
export function loginSeo(org: SeoOrg): Seo {
  const landing = landingSeo(org);
  return {
    ...landing,
    title: `Log in | ${landing.siteName}`,
    description: `Student and staff login for ${landing.siteName}.`,
    url: `${landing.url}login`,
    index: false,
    jsonLd: undefined,
  };
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** The tags as HTML. Everything here comes from what institutes type, so all of it is escaped. */
export function renderHead(seo: Seo): string {
  const meta = (kind: 'name' | 'property', key: string, value?: string) =>
    value ? `<meta data-seo ${kind}="${key}" content="${escape(value)}">` : '';
  return [
    `<title data-seo>${escape(seo.title)}</title>`,
    meta('name', 'description', seo.description),
    meta('name', 'robots', seo.index ? 'index, follow, max-image-preview:large' : 'noindex'),
    `<link data-seo rel="canonical" href="${escape(seo.url)}">`,
    seo.icon ? `<link data-seo rel="icon" href="${escape(seo.icon)}"><link data-seo rel="apple-touch-icon" href="${escape(seo.icon)}">` : '',
    meta('name', 'apple-mobile-web-app-title', seo.siteName),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:site_name', seo.siteName),
    meta('property', 'og:url', seo.url),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    meta('property', 'og:image', seo.image),
    meta('name', 'twitter:card', seo.image ? 'summary_large_image' : 'summary'),
    seo.jsonLd ? `<script data-seo type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
