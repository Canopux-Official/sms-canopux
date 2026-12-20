import { Request, Response } from 'express';
import { mailFrom, sendMail } from '../config/mailer';
import DemoRequest from '../models/DemoRequest';
import Organization from '../models/Organization';
import { emailBrandFooter, escapeHtml } from '../utils/emailBrand';
import { hit } from '../utils/loginLimit';
import { SUPPORT_EMAIL, SUSPENDED_MESSAGE } from '../utils/support';

const MAX_WRONG_CODES = 60;
const MAX_REQUESTS_PER_IP = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export const findInstitute = async (req: Request, res: Response) => {
  try {
    const code = String(req.params.code ?? '').trim().toLowerCase();
    const valid = /^[a-z0-9][a-z0-9_-]{0,31}$/.test(code);
    const byAddress = req.query.by === 'address';
    const organization = valid
      ? (byAddress ? null : await Organization.findOne({ username: code }).select('name slug status branding.logoUrl').lean())
        ?? await Organization.findOne({ slug: code }).select('name slug status branding.logoUrl').lean()
      : null;

    if (!organization) {
      const wrong = await hit(`institute-code:${req.ip || 'unknown'}`);
      return wrong > MAX_WRONG_CODES
        ? res.status(429).json({ success: false, message: 'Too many wrong codes. Please wait 15 minutes and try again.' })
        : res.status(404).json({ success: false, message: 'No institute found with this code. Please check it with your institute.' });
    }
    if (organization.status === 'suspended') {
      return res.status(403).json({ success: false, message: SUSPENDED_MESSAGE });
    }
    return res.status(200).json({
      success: true,
      institute: { name: organization.name, slug: organization.slug, logoUrl: organization.branding?.logoUrl || '' },
    });
  } catch (error) {
    console.error('Error finding institute:', error);
    return res.status(500).json({ success: false, message: 'Could not check the code. Please try again.' });
  }
};

const demoEmail = (fields: Record<string, string>) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
    <div style="background-color: #0b2021; padding: 24px 20px;"><h1 style="color: #ffffff; margin: 0; font-size: 20px;">New demo request</h1></div>
    <table style="width: 100%; border-collapse: collapse; padding: 20px;">
      ${Object.entries(fields).map(([label, value]) => `<tr><td style="padding: 10px 20px; color: #777; font-size: 13px; width: 110px;">${label}</td><td style="padding: 10px 20px; font-size: 15px;">${escapeHtml(value)}</td></tr>`).join('')}
    </table>
${emailBrandFooter}
  </div>`;

export const bookDemo = async (req: Request, res: Response) => {
  try {
    const text = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 100) : '');
    const name = text(req.body?.name);
    const institute = text(req.body?.institute);
    const city = text(req.body?.city);
    const phone = text(req.body?.phone).replace(/\D/g, '').replace(/^(?:0|91)(?=\d{10}$)/, '');

    if (name.length < 2 || institute.length < 2 || city.length < 2) {
      return res.status(400).json({ success: false, message: 'Please fill in your name, institute and city.' });
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    const done = { success: true, message: 'Thank you. We will call you soon to fix a time.' };
    if (await DemoRequest.exists({ phone, createdAt: { $gte: new Date(Date.now() - DAY_MS) } })) {
      return res.status(200).json(done);
    }
    if (await hit(`demo:${req.ip || 'unknown'}`) > MAX_REQUESTS_PER_IP) {
      return res.status(429).json({ success: false, message: 'Too many requests. Please try again later or message us on WhatsApp.' });
    }

    await DemoRequest.create({ name, institute, city, phone });
    await sendMail({
      from: mailFrom('Vidyorbit'),
      to: SUPPORT_EMAIL,
      subject: `Demo request from ${institute}`,
      html: demoEmail({ Name: name, Institute: institute, Phone: phone, City: city }),
    }).catch((error) => console.error('Failed to email demo request:', error));

    return res.status(201).json(done);
  } catch (error) {
    console.error('Error booking demo:', error);
    return res.status(500).json({ success: false, message: 'Could not send your request. Please try again.' });
  }
};
