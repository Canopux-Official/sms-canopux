import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import materialController from '../controllers/materialcontroller';
import { sendPlanReminders } from '../services/planReminders';

const router = Router();

router.get('/cleanup', async (req: Request, res: Response) => {
  const given = Buffer.from(String(req.headers.authorization ?? ''));
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ''}`);
  if (!process.env.CRON_SECRET || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const [reminders, cleanup] = await Promise.allSettled([
    sendPlanReminders(),
    materialController.cleanupInactiveMaterials(),
  ]);
  if (reminders.status === 'rejected') console.error('Plan reminders failed:', reminders.reason);
  if (cleanup.status === 'rejected') console.error('Cleanup failed:', cleanup.reason);

  const ok = reminders.status === 'fulfilled' && cleanup.status === 'fulfilled';
  res.status(ok ? 200 : 500).json({
    success: ok,
    reminders: reminders.status === 'fulfilled' ? reminders.value : null,
    cleanup: cleanup.status === 'fulfilled',
  });
});

export default router;
