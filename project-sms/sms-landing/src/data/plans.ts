export type Billing = 'monthly' | 'yearly';

export interface Plan {
  id: string;
  name: string;
  students: number;
  monthly: number;
  yearly: number;
  note?: string;
  popular?: boolean;
}

export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', students: 100, monthly: 799, yearly: 8599 },
  {
    id: 'growth',
    name: 'Growth',
    students: 300,
    monthly: 1199,
    yearly: 12799,
    note: 'Under 100 students today but growing? This plan gives you room to grow.',
    popular: true,
  },
  { id: 'pro', name: 'Pro', students: 500, monthly: 1499, yearly: 15999 },
];

export const YEARLY_MONTHS = 12;

export const yearlyFull = (plan: Plan) => plan.monthly * (YEARLY_MONTHS - 1);

export interface FeatureGroup {
  title: string;
  items: string[];
}

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    title: 'Your brand',
    items: [
      'Your institute name, logo and colour in the app and the student portal',
      'Your own web address, like yourname.vidyorbit.canopux.org',
      'A public website with your courses, faculty and results, which you edit yourself',
    ],
  },
  {
    title: 'Students',
    items: [
      'Add students one by one, or import them all from an Excel sheet',
      'Organise them by stream, target exam, subject and session',
      'Each student logs in with their own enrollment number and password',
      'Deactivate students who leave. Their place on your plan becomes free again',
    ],
  },
  {
    title: 'Attendance',
    items: [
      'Mark attendance class by class, on a phone or a computer',
      'Students see their own attendance month by month',
    ],
  },
  {
    title: 'Tests and results',
    items: [
      'Create tests, enter marks and publish results when you are ready',
      'Ranks are worked out for you',
      'Students see their marks and download report cards as PDF',
    ],
  },
  {
    title: 'Fees',
    items: [
      'Fee structures with instalments, for each class or course',
      'Record payments and print a receipt on the spot',
      'A dues list of who owes what, which you can download for Excel',
      'Students see what they have paid and what is still due',
    ],
  },
  {
    title: 'Study material and notices',
    items: [
      'Folders for each class, with files and links inside',
      'A notice board that every student sees when they log in',
    ],
  },
  {
    title: 'Your team',
    items: [
      'Add more admins and choose what each one can open',
      'Admins confirm their login with a code sent to their email',
      'Works in any browser, on phones and computers',
    ],
  },
];

export const OFFERS = {
  trialDays: 7,
  setupFeeMonthly: 99,
};

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
