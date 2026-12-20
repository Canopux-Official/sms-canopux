import { Worker, Job } from 'bullmq';
import { sendMail } from '../config/mailer';

const redisUrl = process.env.REDIS_URL;

const connection = redisUrl ? { url: redisUrl } : undefined;

export const emailWorker = connection ? new Worker(
  'email-queue',
  async (job: Job) => {
    const { to, subject, html, from } = job.data;
    
    console.log(`[EmailWorker] Sending email to ${to}...`);
    
    try {
      const info = await sendMail({
        from,
        to,
        subject,
        html,
      });
      console.log(`[EmailWorker] Email sent successfully to ${to}. Message ID: ${info.messageId}`);
    } catch (error) {
      console.error(`[EmailWorker] Failed to send email to ${to}:`, error);
      throw error; // Re-throw so BullMQ knows it failed and can retry
    }
  },
  { connection }
) : null;

if (emailWorker) {
  emailWorker.on('failed', (job, err) => {
    console.error(`[EmailWorker] Job ${job?.id} failed:`, err);
  });
} else {
  console.log('[EmailWorker] Redis not configured. Email worker will not start.');
}
