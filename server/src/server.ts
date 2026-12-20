
import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import connectDB from './config/db';

// --- Route imports ---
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
import platformPlanRoutes from './routes/platform/planRoutes';
import platformInvoiceRoutes from './routes/platform/invoiceRoutes';
import adminBillingRoutes from './routes/admin/admin.billingRoutes';
import adminSettingsRoutes from './routes/admin/admin.BrandingRoutes';

// -----------------------------------------------------------------------
// App setup
// -----------------------------------------------------------------------
const app = express();

app.set('trust proxy', 1); // Required for rate-limiter behind Vercel's proxy

app.use(helmet());
app.use(compression());

// CORS — tighten origin to your actual frontend URL
// app.use(
//   cors({
//     origin: process.env.CLIENT_LINK,
//     credentials: true,
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
//   })
// );

import cookieParser from 'cookie-parser';

app.use(cors({
  origin: (origin: any, callback: any) => {
    const allowed = /^https:\/\/([a-z0-9-]+\.)?vidyorbit\.canopux\.org$/;
    if (!origin || allowed.test(origin) || origin.startsWith('http://localhost')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  maxAge: 7200 // browsers ask again before every request without this
}));

app.use(cookieParser());

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

import { createClient } from 'redis';
import { RedisStore } from 'rate-limit-redis';

// Initialize Redis Client
const redisClient = process.env.REDIS_URL ? createClient({ url: process.env.REDIS_URL }) : null;

if (redisClient) {
  redisClient.connect().catch(console.error);
}

// Rate limiter
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    store: redisClient ? new RedisStore({
      sendCommand: (...args: string[]) => redisClient.sendCommand(args),
    }) : undefined, // Fallbacks to memory if no Redis
    keyGenerator: (req: any) => req.organizationId ? String(req.organizationId) : ipKeyGenerator(req.ip),
    message: { success: false, error: 'Too many requests. Please try again later.' },
  })
);

// -----------------------------------------------------------------------
// DB middleware — runs before EVERY route.
// connectDB() is idempotent: it returns the cached connection if healthy.
// This is the correct pattern for Vercel serverless.
// -----------------------------------------------------------------------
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

// -----------------------------------------------------------------------
// Routes
// -----------------------------------------------------------------------
app.get('/landingPage', resolveTenant, (req: Request, res: Response) => {
  landingPageController.getLandingPage(req as any, res);
});

app.use('/auth', authRoutes);

// Admin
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

// Student
app.use('/student/studentProfile', studentProfileRoutes);
app.use('/student/material', studentMaterialRoutes);
app.use('/student/notice', studentNoticeRoutes);
app.use('/student/attendance', studentAttendanceRoutes);
app.use('/student/marks', studentMarksRoutes);

app.use('/admin/feeStructure', adminFeeStructureRoutes);
app.use('/admin/fee', adminFeeRoutes);
app.use('/student/fee', studentFeeRoutes);

// Cron
app.use('/api/cron', cronRoutes);



// Platform (Canopux Admin App — admin.vidyorbit.canopux.org calls these under /platform/*.
app.use('/platform/auth', platformAuthRoutes);
app.use('/platform/organizations', platformOrganizationRoutes);
app.use('/platform/plans', platformPlanRoutes);
app.use('/platform/invoices', platformInvoiceRoutes);

// Institute's own read-only view of its plan/subscription/invoice history (superadmin only).
app.use('/admin/billing', adminBillingRoutes);


// -----------------------------------------------------------------------
// Global error handler
// -----------------------------------------------------------------------
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[App] Unhandled error:', err.message);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// -----------------------------------------------------------------------
// Local dev only — Vercel runs the exported app directly, not via listen()
// -----------------------------------------------------------------------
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