import { PRODUCT } from './site';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
}

export interface ModulePageData extends PageMeta {
  key: 'fees' | 'attendance' | 'portal';
  label: string;
  heading: string;
  lead: string;
  points: { title: string; text: string }[];
  questions: { q: string; a: string }[];
}

export const HOME: PageMeta = {
  path: '/',
  title: `${PRODUCT.name}: Coaching Institute Management Software`,
  description: `${PRODUCT.name} is student management software for coaching institutes in India. Attendance, marks, fees, notices and study material in one place, with a student portal.`,
};

export const MODULE_PAGES: ModulePageData[] = [
  {
    key: 'fees',
    path: '/fee-management',
    label: 'Fee management',
    title: `Fee Management Software for Coaching Institutes | ${PRODUCT.name}`,
    description: `Set fee structures with instalments, record payments, print receipts and see who still owes. Fee management for coaching institutes, part of ${PRODUCT.name}.`,
    heading: 'Fee management for coaching institutes',
    lead: `${PRODUCT.name} keeps every student’s fee, instalments and payments in one record, so you know who has paid and who still owes.`,
    points: [
      { title: 'Set the fee once', text: 'Make a fee structure for a class and target exam, split it into instalments and assign it to students.' },
      { title: 'Record each payment', text: 'Enter cash, UPI, card, bank transfer or cheque. Every payment gets a receipt number, and you can print the receipt on the spot.' },
      { title: 'Follow up on dues', text: 'The dues list shows who owes what. Download it as a spreadsheet file before you start calling.' },
      { title: 'Let students check', text: 'Students see their own instalments, payments and what is still due under My Fees.' },
    ],
    questions: [
      { q: 'Can I give one student a discount?', a: 'Yes. You can give a single student a discount and note the reason, for example a sibling discount.' },
      { q: 'Can students pay their fees online?', a: 'Not yet. You collect the money as you do now and record it. Students see what they have paid and what is due.' },
      { q: 'Does fee management cost extra?', a: 'No. Every plan has every feature. You pick a plan by the number of students.' },
    ],
  },
  {
    key: 'attendance',
    path: '/attendance',
    label: 'Attendance',
    title: `Attendance Software for Coaching Institutes | ${PRODUCT.name}`,
    description: `Mark class attendance on a phone or computer. Students see their own days and percentage on a calendar. Attendance for coaching institutes, part of ${PRODUCT.name}.`,
    heading: 'Student attendance for coaching institutes',
    lead: `With ${PRODUCT.name} you mark the whole class present in one click, change anyone who is absent and save the day.`,
    points: [
      { title: 'Mark a class quickly', text: 'Tap a cell for present or absent, or mark everyone present and change only the students who are away.' },
      { title: 'Check before you save', text: 'Review the day before saving it, then look back over the month in one grid.' },
      { title: 'Use any device', text: 'It opens in the browser on a phone or a computer, so there is nothing to install.' },
      { title: 'Students see it too', text: 'Each student has a calendar with their present days, absent days and attendance percentage.' },
    ],
    questions: [
      { q: 'Can teachers mark attendance?', a: 'Yes. Create a staff account and switch on the attendance module for it. You choose which modules each account opens.' },
      { q: 'Can parents see attendance?', a: 'There is no parent login today. Students can open their own attendance from the student portal.' },
      { q: 'Do I have to type in all my students?', a: 'No. You can add students one by one or import them from an Excel sheet.' },
    ],
  },
  {
    key: 'portal',
    path: '/student-portal',
    label: 'Student portal',
    title: `Student Portal for Coaching Institutes | ${PRODUCT.name}`,
    description: `Give every student a login for attendance, results, fees, notices and study material, under your institute’s own name and logo. Part of ${PRODUCT.name}.`,
    heading: 'A student portal with your institute’s name on it',
    lead: `Every student in ${PRODUCT.name} gets a login to see their own attendance, results, fees, notices and study material.`,
    points: [
      { title: 'Your name and logo', text: 'Students see your institute’s name, logo and colour, at your own web address like yourname.vidyorbit.canopux.org.' },
      { title: 'Results and report cards', text: 'Once you publish a test, students see their marks and rank and can download the report card as a PDF.' },
      { title: 'Notices that reach the right class', text: 'Send a notice to everyone, or only to one class, stream or target exam.' },
      { title: 'Study material in folders', text: 'Students open the folders for their class and subject, with links, references and due dates.' },
    ],
    questions: [
      { q: 'How do students log in?', a: 'They use their enrollment number and password, in any browser, on a phone or a computer.' },
      { q: 'Is there a mobile app?', a: 'Not in the Play Store or App Store. It runs in the browser, so there is nothing to install.' },
      { q: 'Can a student see another student’s records?', a: 'No. Students see only what is meant for them.' },
    ],
  },
];

export const pageFor = (path: string) => MODULE_PAGES.find((page) => page.path === (path.replace(/\/+$/, '') || '/'));
