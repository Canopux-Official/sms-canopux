import { renderToString } from 'react-dom/server';
import App from './App';
import { CONTACT, PRODUCT } from './data/site';
import { QUESTIONS } from './data/questions';
import { PLANS } from './data/plans';
import { HOME, MODULE_PAGES, type ModulePageData } from './data/pages';

const url = `https://${PRODUCT.host}/`;
const canopux = {
  '@type': 'Organization',
  '@id': `${CONTACT.site}/#organization`,
  name: 'Canopux',
  url: `${CONTACT.site}/`,
  email: CONTACT.email,
  telephone: CONTACT.phone,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Bhubaneswar',
    addressRegion: 'Odisha',
    postalCode: '751003',
    addressCountry: 'IN',
  },
  sameAs: ['https://www.linkedin.com/company/canopux', 'https://twitter.com/canopux', 'https://github.com/Canopux-Official', 'https://www.instagram.com/canopux_team/'],
};

const website = { '@type': 'WebSite', '@id': `${url}#website`, name: PRODUCT.name, alternateName: [`${PRODUCT.name} by Canopux`, PRODUCT.host], url, inLanguage: 'en-IN', publisher: { '@id': canopux['@id'] } };

const faq = (id: string, questions: readonly { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  '@id': id,
  mainEntity: questions.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

const homeLd = {
  '@context': 'https://schema.org',
  '@graph': [
    canopux,
    website,
    {
      '@type': 'SoftwareApplication',
      '@id': `${url}#software`,
      name: PRODUCT.name,
      alternateName: 'Canopux SMS',
      url,
      image: `${url}og-image.jpg`,
      description:
        'Student management software for coaching institutes: attendance, marks, fees, notices, study material and a student portal.',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web browser',
      featureList: ['Attendance register', 'Marks, ranks and report cards', 'Fee instalments and receipts', 'Notices', 'Study material', 'Student portal', 'Institute website'],
      publisher: { '@id': canopux['@id'] },
      offers: PLANS.map((plan) => ({
        '@type': 'Offer',
        name: `${plan.name}, up to ${plan.students} students`,
        url: `${url}#pricing`,
        priceCurrency: 'INR',
        price: plan.monthly,
        priceSpecification: { '@type': 'UnitPriceSpecification', price: plan.monthly, priceCurrency: 'INR', unitCode: 'MON' },
      })),
    },
    faq(`${url}#questions`, QUESTIONS),
  ],
};

const moduleLd = (page: ModulePageData) => {
  const pageUrl = `https://${PRODUCT.host}${page.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      canopux,
      website,
      { '@type': 'WebPage', '@id': pageUrl, url: pageUrl, name: page.title, description: page.description, inLanguage: 'en-IN', isPartOf: { '@id': website['@id'] }, about: { '@id': `${url}#software` } },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: PRODUCT.name, item: url },
          { '@type': 'ListItem', position: 2, name: page.label, item: pageUrl },
        ],
      },
      faq(`${pageUrl}#questions`, page.questions),
    ],
  };
};

export const pages = [
  { ...HOME, html: renderToString(<App path="/" />), jsonLd: homeLd as object },
  ...MODULE_PAGES.map((page) => ({
    path: page.path,
    title: page.title,
    description: page.description,
    html: renderToString(<App path={page.path} />),
    jsonLd: moduleLd(page) as object,
  })),
];
