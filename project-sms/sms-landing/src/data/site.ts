/** Product name and contact details, in one place. Contact details match canopux.org. */
export const PRODUCT = {
  name: 'Vidyorbit',
  /** This page. Institutes are served from <slug>.host. */
  host: 'vidyorbit.canopux.org',
};

const DEMO_MESSAGE = `Hello, I run a coaching institute and would like a demo of ${PRODUCT.name}.`;

export const CONTACT = {
  demoUrl: `https://wa.me/918260783152?text=${encodeURIComponent(DEMO_MESSAGE)}`,
  email: 'hello@canopux.org',
  phone: '+91 82607 83152',
  phoneUrl: 'tel:+918260783152',
  city: 'Bhubaneswar, Odisha',
  site: 'https://www.canopux.org',
};

export const SECTIONS = [
  { id: 'modules', label: 'Modules' },
  { id: 'students', label: 'For students' },
  { id: 'fees', label: 'Fees' },
  { id: 'start', label: 'Getting started' },
  { id: 'questions', label: 'Questions' },
];
