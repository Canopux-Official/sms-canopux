import dotenv from 'dotenv';
dotenv.config();
process.env.TZ = 'Asia/Kolkata';

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import connectDB from './config/db';
import { hideServerErrors, rejectOperators, rejectUnsafeLinks } from './middlewares/requestSafety';
import { oneAtATime } from './utils/lock';

import authRoutes from './routes/auth/auth';
import adminStudentRoutes from './routes/admin/admin.student';
import adminStreamRoutes from './routes/admin/admin.stream';
import adminTargetExamRoutes from './routes/admin/admin.targetExam';
import adminSubjectRoutes from './routes/admin/admin.subject';
import materialRoutes from './routes/admin/admin.materialRoutes';
import studentMaterialRoutes from './routes/student/studentMaterialRoutes';
import studentProfileRoutes from './routes/student/studentProfileRoutes';
import adminNoticeRoutes from './routes/admin/admin.noticeRoutes';
import studentNoticeRoutes from './routes/student/studentNoticeRoutes';
import adminDashboardRoutes from './routes/admin/admin.dashboardRoutes';
import adminAttendanceRoutes from './routes/admin/admin.attendanceRoutes';
import adminControlRoutes from './routes/admin/admin.controlRoutes';
import studentAttendanceRoutes from './routes/student/student.attendanceRoutes';
import cronRoutes from './routes/cronRoutes';
import adminLandingPageRoutes from './routes/admin/admin.landingPageRoutes';
import adminMarksRoutes from './routes/admin/admin.marksRoutes';
import studentMarksRoutes from './routes/student/studentMarksRoutes';
import adminFeeStructureRoutes from './routes/admin/admin.feeStructureRoutes';
import adminFeeRoutes from './routes/admin/admin.feeRoutes';
import studentFeeRoutes from './routes/student/studentFeeRoutes';
import landingPageController from './controllers/landingPageController';
import resolveTenant from './middlewares/resolveTenant';


import platformAuthRoutes from './routes/platform/platformAuthRoutes';
import platformOrganizationRoutes from './routes/platform/organizationRoutes';
import { bookDemo, findInstitute } from './controllers/publicController';
import platformDemoRequestRoutes from './routes/platform/demoRequestRoutes';
import platformPlanRoutes from './routes/platform/planRoutes';
import platformInvoiceRoutes from './routes/platform/invoiceRoutes';
import adminBillingRoutes from './routes/admin/admin.billingRoutes';
import adminUploadRoutes from './routes/admin/admin.uploadRoutes';
import adminSettingsRoutes from './routes/admin/admin.BrandingRoutes';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(compression());

const ALLOWED_ORIGIN = /^(https:\/\/([a-z0-9-]+\.)?vidyorbit\.canopux\.org|https?:\/\/localhost(:\d+)?|capacitor:\/\/localhost)$/;

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || ALLOWED_ORIGIN.test(origin)),
  credentials: true,
  maxAge: 7200
}));

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(hideServerErrors);
app.use(rejectOperators);
app.use(rejectUnsafeLinks);

const signedInUser = (req: Request): string | null => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return null;
  try {
    return String((jwt.verify(token, process.env.JWT_SECRET as string) as any).id);
  } catch {
    return null;
  }
};

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: (req: Request) => (signedInUser(req) ? 1000 : 3000),
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req: Request) => req.method === 'OPTIONS',
    keyGenerator: (req: Request) => {
      const user = signedInUser(req);
      return user ? `user:${user}` : ipKeyGenerator(req.ip || 'unknown');
    },
    message: { success: false, message: 'Too many requests. Please try again in a few minutes.' },
  })
);

app.use(async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('[App] DB unavailable:', err);
    res.status(503).json({
      success: false,
      message: 'Database temporarily unavailable. Please retry in a moment.',
    });
  }
});

app.get('/landingPage', resolveTenant, (req: Request, res: Response) => {
  landingPageController.getLandingPage(req as any, res);
});

app.get('/institute/:code', findInstitute);
app.post('/demo-requests', oneAtATime((req) => `demo:${String(req.body?.phone).slice(-10)}`), bookDemo);

app.use('/auth', authRoutes);

app.use('/admin/dashboard', adminDashboardRoutes);
app.use('/admin/studentControl', adminStudentRoutes);
app.use('/admin/streamControl', adminStreamRoutes);
app.use('/admin/targetExamControl', adminTargetExamRoutes);
app.use('/admin/subjectControl', adminSubjectRoutes);
app.use('/admin/material', materialRoutes);
app.use('/admin/notice', adminNoticeRoutes);
app.use('/admin/attendance', adminAttendanceRoutes);
app.use('/admin/control', adminControlRoutes);
app.use('/admin/landingPage', adminLandingPageRoutes);
app.use('/admin/marks', adminMarksRoutes);
app.use('/admin/branding', adminSettingsRoutes);

app.use('/student/studentProfile', studentProfileRoutes);
app.use('/student/material', studentMaterialRoutes);
app.use('/student/notice', studentNoticeRoutes);
app.use('/student/attendance', studentAttendanceRoutes);
app.use('/student/marks', studentMarksRoutes);

app.use('/admin/feeStructure', adminFeeStructureRoutes);
app.use('/admin/fee', adminFeeRoutes);
app.use('/student/fee', studentFeeRoutes);

app.use('/api/cron', cronRoutes);



app.use('/platform/auth', platformAuthRoutes);
app.use('/platform/organizations', platformOrganizationRoutes);
app.use('/platform/plans', platformPlanRoutes);
app.use('/platform/demo-requests', platformDemoRequestRoutes);
app.use('/platform/invoices', platformInvoiceRoutes);

app.use('/admin/billing', adminBillingRoutes);
app.use('/admin/uploads', adminUploadRoutes);


app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.status >= 400 && err.status < 500) {
    const message = err.status === 413 ? 'This is too large to save. Use smaller images.' : 'Invalid request';
    res.status(err.status).json({ success: false, message });
    return;
  }
  console.error('[App] Unhandled error:', err.message);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
  const PORT = process.env.PORT || 3000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => console.log(`[App] Server running on port ${PORT}`));
    })
    .catch((err) => {
      console.error('[App] Failed to start server:', err);
      process.exit(1);
    });
}

export default app;
