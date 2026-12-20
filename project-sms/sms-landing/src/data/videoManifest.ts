import {
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FolderOpen,
  GitBranch,
  Globe,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Palette,
  Repeat,
  Target,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';

/**
 * Single source of truth for the product demo videos.
 *
 * Every key maps to four files in public/videos/v1:
 *   <key>.mp4 / <key>.webp        1440x784, 30fps  (desktop)
 *   <key>-sm.mp4 / <key>-sm.webp   800x436, 30fps  (phones, slow connections)
 *
 * The copy next to each key describes what the recording really shows. If a recording is
 * replaced, update its text here and bump the v1 folder: the files are cached forever.
 */
export type DemoRole = 'admin' | 'student';

export interface DemoVideo {
  key: string;
  role: DemoRole;
  group: string;
  /** Same wording as the sidebar item inside the product. */
  label: string;
  title: string;
  desc: string;
  points: string[];
  /** Route shown in the browser frame. */
  path: string;
  icon: LucideIcon;
  /** Long form-filling recordings play slightly faster. */
  rate: number;
}

export const VIDEO_WIDTH = 1440;
export const VIDEO_HEIGHT = 784;

/** Set VITE_VIDEO_BASE_URL to serve the same files from a CDN instead of this site. */
const BASE = (import.meta.env.VITE_VIDEO_BASE_URL || '/videos/v1').replace(/\/$/, '');

const demo = (key: string, rate: number, d: Omit<DemoVideo, 'key' | 'role' | 'rate'>): DemoVideo => ({
  key,
  role: key.startsWith('student-') ? 'student' : 'admin',
  rate,
  ...d,
});

export const DEMOS = {
  adminStudents: demo('admin-students', 1.75, {
    group: 'Every day',
    label: 'Students Directory',
    title: 'Student Management',
    desc: 'Add a student once, with class, stream, target exams and subjects. Then search, filter or deactivate from one directory.',
    points: ['Full student profiles', 'Excel import', 'Filter by class or exam'],
    path: 'admin/students',
    icon: Users,
  }),
  adminAttendance: demo('admin-attendance', 1, {
    group: 'Every day',
    label: 'Attendance',
    title: 'Attendance Tracking',
    desc: 'Tap a cell for present or absent, or mark the whole class present in one click, then save the day.',
    points: ['Mark all present', 'Monthly grid', 'Review before saving'],
    path: 'admin/attendance',
    icon: CalendarCheck,
  }),
  adminMarks: demo('admin-marks', 1.4, {
    group: 'Every day',
    label: 'Marks & Exams',
    title: 'Academic Management',
    desc: 'Create a test, assign the right students, enter marks in a simple table and publish the results.',
    points: ['Test creation', 'Marks entry', 'Result publishing'],
    path: 'admin/marks',
    icon: ClipboardList,
  }),
  adminNotices: demo('admin-notices', 1, {
    group: 'Every day',
    label: 'Add Notice',
    title: 'Communication',
    desc: 'Write a notice and send it to everyone, or only to a chosen class, stream or target exam.',
    points: ['Targeted broadcasts', 'Notice board', 'Tags and filters'],
    path: 'admin/notice',
    icon: Megaphone,
  }),
  adminMaterials: demo('admin-materials', 1.2, {
    group: 'Every day',
    label: 'Upload Material',
    title: 'Study Material',
    desc: 'Create a class space for an exam and stream, then add subject folders, file links, references and due dates.',
    points: ['Subject folders', 'File and reference links', 'Due dates'],
    path: 'admin/upload',
    icon: FolderOpen,
  }),
  adminStreams: demo('admin-streams', 1.1, {
    group: 'Academic setup',
    label: 'Streams Manager',
    title: 'Streams',
    desc: 'Add the streams you teach, such as Science, Commerce or Humanities, and switch any of them on or off.',
    points: ['Add in seconds', 'On/off switch', 'Used across the platform'],
    path: 'admin/streams',
    icon: GitBranch,
  }),
  adminExams: demo('admin-exams', 1.1, {
    group: 'Academic setup',
    label: 'Target Exams',
    title: 'Target Exams',
    desc: 'List the boards and entrance exams your students prepare for. Students, material and notices can all be grouped by them.',
    points: ['JEE, NEET, CUET, boards', 'On/off switch', 'Groups students and content'],
    path: 'admin/target-exams',
    icon: Target,
  }),
  adminSessions: demo('admin-sessions', 1.1, {
    group: 'Academic setup',
    label: 'Session Manager',
    title: 'Year-end Promotion',
    desc: 'Move a whole batch to the next session. Choose promote, retain or discontinue for each student and confirm once.',
    points: ['Batch promotion', 'Per-student choice', 'Session rollover'],
    path: 'admin/session',
    icon: Repeat,
  }),
  adminWebsite: demo('admin-website', 1.4, {
    group: 'Your institute',
    label: 'Landing Page Content',
    title: 'Your Public Website',
    desc: 'Edit your institute’s own website beside a live preview: hero, courses, results, faculty, FAQs and gallery.',
    points: ['Live preview', 'No code needed', 'One-click publish'],
    path: 'admin/landing-page',
    icon: Globe,
  }),
  adminBranding: demo('admin-branding', 1.3, {
    group: 'Your institute',
    label: 'Branding',
    title: 'Your Brand',
    desc: 'Set your institute’s name, logo and browser icon, and preview the result before you save.',
    points: ['Name and logo', 'Live preview', 'Your own subdomain'],
    path: 'admin/branding',
    icon: Palette,
  }),
  adminAccess: demo('admin-access', 1.4, {
    group: 'Your institute',
    label: 'Admin Access Control',
    title: 'Role-Based Access',
    desc: 'Create an account for a staff member and switch on only the modules they should use.',
    points: ['Staff accounts', 'Per-module switches', 'Change access any time'],
    path: 'admin/control',
    icon: KeyRound,
  }),
  adminBilling: demo('admin-billing', 1, {
    group: 'Your institute',
    label: 'Billing & Plan',
    title: 'Your Canopux Plan',
    desc: 'See your plan, days remaining, invoices and a month-by-month summary of your Canopux subscription.',
    points: ['Plan status', 'Invoice downloads', 'Monthly summary'],
    path: 'admin/billing',
    icon: CreditCard,
  }),
  studentDashboard: demo('student-dashboard', 1, {
    group: 'Student portal',
    label: 'Dashboard',
    title: 'Student Dashboard',
    desc: 'New study material and the latest announcements, the moment a student signs in.',
    points: ['New this week', 'Latest announcements', 'Quick help contacts'],
    path: 'student/dashboard',
    icon: LayoutDashboard,
  }),
  studentProfile: demo('student-profile', 1, {
    group: 'Student portal',
    label: 'My Profile',
    title: 'Student Profile',
    desc: 'Enrollment number, class, target exams and subjects in one place, with a simple password change.',
    points: ['Academic details', 'Enrolled subjects', 'Password change'],
    path: 'student/profile',
    icon: UserRound,
  }),
  studentMaterials: demo('student-materials', 1, {
    group: 'Student portal',
    label: 'Study Materials',
    title: 'Assignments & Material',
    desc: 'Open a class, pick a subject and view the assignment with its due date and attachments.',
    points: ['Browse by subject', 'Due dates', 'Attachments'],
    path: 'student/material',
    icon: GraduationCap,
  }),
  studentNotices: demo('student-notices', 0.85, {
    group: 'Student portal',
    label: 'Notice Board',
    title: 'Notice Board',
    desc: 'Holidays, exam dates and updates meant for this student, newest first.',
    points: ['Only relevant notices', 'Newest first', 'Dated and tagged'],
    path: 'student/notices',
    icon: Megaphone,
  }),
  studentAttendance: demo('student-attendance', 1, {
    group: 'Student portal',
    label: 'Attendance',
    title: 'My Attendance',
    desc: 'Present days, absent days and a percentage, with a calendar for the whole year.',
    points: ['Yearly calendar', 'Live percentage', 'Present and absent totals'],
    path: 'student/attendance',
    icon: CalendarCheck,
  }),
} satisfies Record<string, DemoVideo>;

export const ALL_DEMOS: DemoVideo[] = Object.values(DEMOS);
export const demosFor = (role: DemoRole) => ALL_DEMOS.filter((d) => d.role === role);

type NetworkInfo = { saveData?: boolean; effectiveType?: string };
const network = (): NetworkInfo =>
  (navigator as Navigator & { connection?: NetworkInfo }).connection ?? {};

const prefersSmall = () =>
  window.matchMedia('(max-width: 768px)').matches || /2g|3g/.test(network().effectiveType ?? '');

/** Visitors who asked for less motion or less data get posters and a play button. */
export const canAutoplay = () =>
  !network().saveData && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const videoSrc = (v: DemoVideo) => `${BASE}/${v.key}${prefersSmall() ? '-sm' : ''}.mp4`;
export const posterSrc = (v: DemoVideo) => `${BASE}/${v.key}.webp`;
export const posterSrcSet = (v: DemoVideo) =>
  `${BASE}/${v.key}-sm.webp 800w, ${BASE}/${v.key}.webp ${VIDEO_WIDTH}w`;
