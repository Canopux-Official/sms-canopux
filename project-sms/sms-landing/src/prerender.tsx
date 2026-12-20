import { renderToString } from 'react-dom/server';
import App from './App';
import { CONTACT, PRODUCT } from './data/site';
import { QUESTIONS } from './data/questions';

/** Build step only: the page as finished HTML, plus its structured data. See scripts/prerender.mjs. */
export const html = renderToString(<App />);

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
};

export const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    canopux,
    { '@type': 'WebSite', '@id': `${url}#website`, name: PRODUCT.name, url, inLanguage: 'en-IN', publisher: { '@id': canopux['@id'] } },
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
    },
    {
      '@type': 'FAQPage',
      '@id': `${url}#questions`,
      mainEntity: QUESTIONS.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ],
};
