// server/src/config/mailer.ts
//
// The one place that sends email: login codes, and new institute login details.
// Set MAIL_USER and MAIL_PASS to the mailbox to send from. The mail server is worked out from the
// address (Gmail, otherwise Hostinger, where canopux.org mail lives); MAIL_HOST overrides it.
// To send from an alias of that mailbox, put the alias in MAIL_FROM: an alias cannot log in itself.
import nodemailer, { SendMailOptions, Transporter } from 'nodemailer';

let transporter: Transporter | null = null;

const mailUser = () => (process.env.MAIL_USER || '').trim();

export function getTransporter(): Transporter {
  if (!transporter) {
    const host = process.env.MAIL_HOST?.trim()
      || (/@gmail\.com$/i.test(mailUser()) ? 'smtp.gmail.com' : 'smtp.hostinger.com');
    const port = Number(process.env.MAIL_PORT) || 465;
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: mailUser(), pass: process.env.MAIL_PASS },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
    });
  }
  return transporter;
}

/** The sender shown to people. */
export const mailFrom = (name: string) => ({ name, address: process.env.MAIL_FROM?.trim() || mailUser() });

export const sendMail = (options: SendMailOptions) => getTransporter().sendMail(options);
