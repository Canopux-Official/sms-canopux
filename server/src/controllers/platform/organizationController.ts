import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../../utils/support';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { mailFrom, sendMail } from '../../config/mailer';
import { emailBrandFooter, emailLoginGuide, escapeHtml, loginUrl } from '../../utils/emailBrand';
import Organization from '../../models/Organization';
import Admin from '../../models/Admin';
import LandingPage from '../../models/LandingPage';
import Student from '../../models/Student';
import Stream from '../../models/Stream';
import Subject from '../../models/Subject';
import TargetExam from '../../models/TargetExam';
import Test from '../../models/Test';
import Result from '../../models/Result';
import Attendance from '../../models/Attendance';
import Notice from '../../models/Notice';
import Material from '../../models/Material';
import Otp from '../../models/Otp';
import Subscription from '../../models/Subscription';
import Invoice from '../../models/Invoice';
import Counter from '../../models/Counter';
import FeeStructure from '../../models/FeeStructure';
import StudentFee from '../../models/StudentFee';
import FeePayment from '../../models/FeePayment';
import Session from '../../models/Session';
import { PlatformAuthRequest } from '../../middlewares/verifyPlatformAuth';
import { getOrganizationBillingSnapshot, serializePlan } from '../../services/billingService';
import { TRIAL_DAYS, TRIAL_MAX_STUDENTS, formatPlanDate, planAccessFromSubscription, trialEndDate } from '../../services/planAccess';
import {
  addInstituteAddress,
  getInstituteAddressStatus,
  removeInstituteAddress,
  setUpInstituteAddress,
} from '../../services/instituteAddressService';

const RESERVED_SLUGS = ['admin', 'www', 'api', 'sms', 'app', 'mail', 'ftp', 'staging', 'vidyorbit', 'canopux', 'platform', 'cdn', 'help', 'support', 'status', 'blog', 'docs', 'demo', 'test', 'dev'];

const normalizeStatus = (status: string): string => (status === 'trial' ? 'active' : status);

const normalizeSlug = (raw: string): string => String(raw).trim().toLowerCase();

const isValidSlugFormat = (slug: string): boolean =>
  /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/.test(slug);

const normalizeUsername = (raw: string): string => String(raw).trim().toLowerCase();

const isValidUsernameFormat = (username: string): boolean =>
  /^[a-z0-9](?:[a-z0-9_-]{1,30}[a-z0-9])?$/.test(username);

const USERNAME_FORMAT_MESSAGE =
  'Institute code must be 3-32 characters: lowercase letters, numbers, hyphens and underscores only, and must start and end with a letter or number';

const generateTempPassword = (): string => {
  const random = crypto.randomBytes(9).toString('base64').replace(/[+/=]/g, '');
  const suffix = String(crypto.randomInt(1000, 10000));
  return `${random.slice(0, 8)}${suffix}!`;
};

const buildCredentialsEmailHtml = (
  orgName: string,
  slug: string,
  username: string,
  phoneNumber: string,
  tempPassword: string,
  trialEnds: Date
): string => {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #2E7D32; padding: 30px 20px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600;">Welcome to Vidyorbit</h1>
        <p style="color: #E8F5E9; margin: 5px 0 0; font-size: 14px;">${orgName}'s account is ready</p>
      </div>
      <div style="padding: 40px 30px;">
        <p style="color: #333333; font-size: 15px; line-height: 1.6;">
          Your institute is set up on Vidyorbit, the student management software by Canopux. Here are your admin login details:
        </p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px 0; color: #777; font-size: 13px;">Login URL</td>
            <td style="padding: 8px 0; font-size: 14px;"><a href="${loginUrl(slug)}" style="color: #2E7D32;">${loginUrl(slug)}</a></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #777; font-size: 13px;">Institute Code<br/><span style="font-size: 11px;">(to log in on the Vidyorbit phone app)</span></td>
            <td style="padding: 8px 0; font-size: 16px; font-family: 'Courier New', monospace; letter-spacing: 1px;">${username}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #777; font-size: 13px;">Phone Number</td>
            <td style="padding: 8px 0; font-size: 14px;">${phoneNumber}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #777; font-size: 13px;">Temporary Password</td>
            <td style="padding: 8px 0; font-size: 16px; font-family: 'Courier New', monospace; letter-spacing: 1px;">${tempPassword}</td>
          </tr>
        </table>
        <p style="color: #D32F2F; font-size: 13px;">
          For security, please log in and change this password from Admin Access Control.
        </p>
        <p style="color: #333333; font-size: 14px; line-height: 1.6; background-color: #E8F5E9; padding: 12px 14px; border-radius: 6px;">
          <strong>Your ${TRIAL_DAYS}-day free trial has started.</strong> Every feature is open, for up to ${TRIAL_MAX_STUDENTS} students, until ${formatPlanDate(trialEnds)}. To pick a plan, reply to this email or call ${SUPPORT_PHONE}.
        </p>
        <p style="color: #555555; font-size: 13px; line-height: 1.6;">
          To share the app with your staff and students, open <strong>Phone App</strong> in the menu. It has your institute code, a QR to print and a ready message to send.
        </p>
        <p style="color: #999999; font-size: 12px; margin-top: 25px;">
          If you weren't expecting this email, please tell us at <a href="mailto:${SUPPORT_EMAIL}" style="color: #2E7D32;">${SUPPORT_EMAIL}</a> or ${SUPPORT_PHONE}.
        </p>
      </div>
${emailLoginGuide(slug, username)}
      <div style="background-color: #f5f5f5; padding: 15px; text-align: center; border-top: 1px solid #eeeeee;">
        <p style="color: #888888; font-size: 12px; margin: 0;">&copy; ${new Date().getFullYear()} Canopux. All rights reserved.</p>
      </div>
${emailBrandFooter}
    </div>
  `;
};

const nameInUse = (name: string, exceptId?: string) =>
  Organization.exists({
    $or: [{ slug: name }, { username: name }],
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });

export const checkSlugAvailability = async (req: Request, res: Response) => {
  try {
    const rawSlug = req.query.slug;

    if (!rawSlug || typeof rawSlug !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'slug query parameter is required'
      });
    }

    const slug = normalizeSlug(rawSlug);

    if (!isValidSlugFormat(slug) || RESERVED_SLUGS.includes(slug)) {
      return res.status(200).json({ success: true, available: false });
    }

    const existing = await nameInUse(slug);
    return res.status(200).json({ success: true, available: !existing });

  } catch (error) {
    console.error('Error checking slug availability:', error);
    return res.status(500).json({ success: false, message: 'Server error checking slug availability' });
  }
};

export const checkUsernameAvailability = async (req: Request, res: Response) => {
  try {
    const rawUsername = req.query.username;
    const excludeId = req.query.excludeId;

    if (!rawUsername || typeof rawUsername !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'username query parameter is required'
      });
    }

    const username = normalizeUsername(rawUsername);

    if (!isValidUsernameFormat(username)) {
      return res.status(200).json({ success: true, available: false });
    }

    const exceptId = typeof excludeId === 'string' && mongoose.Types.ObjectId.isValid(excludeId) ? excludeId : undefined;
    const existing = await nameInUse(username, exceptId);
    return res.status(200).json({ success: true, available: !existing });

  } catch (error) {
    console.error('Error checking username availability:', error);
    return res.status(500).json({ success: false, message: 'Server error checking username availability' });
  }
};

export const getAllOrganizations = async (_req: Request, res: Response) => {
  try {
    const [organizations, counts] = await Promise.all([
      Organization.find({})
        .populate('planId', 'name maxStudents')
        .sort({ createdAt: -1 })
        .lean(),
      Student.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$organizationId', count: { $sum: 1 } } }
      ])
    ]);
    const activeStudents = new Map<string, number>(counts.map((c: any) => [String(c._id), c.count]));

    const data = organizations.map((org: any) => ({
      id: org._id,
      name: org.name,
      slug: org.slug,
      username: org.username || null,
      status: normalizeStatus(org.status),
      subscriptionStatus: org.subscriptionStatus === 'trialing' ? 'active' : org.subscriptionStatus,
      plan: org.planId
        ? {
            id: org.planId._id,
            name: org.planId.name,
            maxStudents: org.planId.maxStudents ?? null
          }
        : null,
      usage: { currentStudentCount: activeStudents.get(String(org._id)) ?? 0 },
      createdAt: org.createdAt
    }));

    return res.status(200).json({ success: true, organizations: data });

  } catch (error) {
    console.error('Error fetching organizations:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching organizations' });
  }
};

export const createOrganization = async (req: Request, res: Response) => {
  let createdOrganization: any = null;

  try {
    const { name, slug: rawSlug, username: rawUsername, primaryContact } = req.body;

    if (
      !name ||
      !rawSlug ||
      !rawUsername ||
      !primaryContact?.name ||
      !primaryContact?.email ||
      !primaryContact?.phone
    ) {
      return res.status(400).json({
        success: false,
        message: 'name, slug, username and primaryContact (name, email, phone) are required'
      });
    }

    const slug = normalizeSlug(rawSlug);

    if (!isValidSlugFormat(slug)) {
      return res.status(400).json({
        success: false,
        message: 'Slug must be 3-32 characters: lowercase letters, numbers and hyphens only, and cannot start or end with a hyphen'
      });
    }

    if (RESERVED_SLUGS.includes(slug)) {
      return res.status(400).json({ success: false, message: 'Slug is reserved' });
    }

    const existingOrg = await nameInUse(slug);
    if (existingOrg) {
      return res.status(409).json({ success: false, message: 'Slug already taken' });
    }

    const username = normalizeUsername(rawUsername);

    if (!isValidUsernameFormat(username)) {
      return res.status(400).json({ success: false, message: USERNAME_FORMAT_MESSAGE });
    }

    const existingUsername = await nameInUse(username);
    if (existingUsername) {
      return res.status(409).json({ success: false, message: 'Institute code already taken' });
    }

    const contactName = String(primaryContact.name).trim();
    const contactEmail = String(primaryContact.email).toLowerCase().trim();
    const contactPhone = String(primaryContact.phone).trim();

    createdOrganization = await Organization.create({
      name: String(name).trim(),
      slug,
      username,
      subdomain: slug,
      status: 'active',
      branding: {},
      websiteEnabled: req.body.websiteEnabled === true,
      customDomainStatus: 'none',
      subscriptionStatus: 'active',
      usage: { currentStudentCount: 0 },
      primaryContact: {
        name: contactName,
        email: contactEmail,
        phone: contactPhone
      }
    });

    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    await Admin.create({
      organizationId: createdOrganization._id,
      name: contactName,
      phoneNumber: contactPhone,
      email: contactEmail,
      password: hashedPassword,
      role: 'superadmin',
      permissions: {
        students: true,
        streams: true,
        targetExams: true,
        subjects: true,
        session: true,
        upload: true,
        notice: true,
        attendance: true,
        marks: true,
        landingPage: true,
        fees: true
      }
    });

    await LandingPage.create({ organizationId: createdOrganization._id });

    const trialStart = new Date();
    const trialEnds = trialEndDate(trialStart);
    await Subscription.create({
      organizationId: createdOrganization._id,
      planSnapshot: {
        name: 'Free trial',
        description: `${TRIAL_DAYS} days free, every feature, up to ${TRIAL_MAX_STUDENTS} students`,
        maxStudents: TRIAL_MAX_STUDENTS,
        durationDays: TRIAL_DAYS,
        pricingModel: 'fixed',
        price: 0,
        pricePerStudent: 0,
        oneTimePrice: 0,
        monthlyMaintenance: 0,
        maintenanceMonths: 0,
      },
      startDate: trialStart,
      endDate: trialEnds,
      status: 'active',
      pricing: { subtotal: 0, discountPercent: 0, discountAmount: 0, taxPercent: 0, taxAmount: 0, total: 0, currency: 'INR' },
      notes: 'Started automatically when the institute was created',
      createdBy: (req as PlatformAuthRequest).platformUser?.email,
      isTrial: true,
    });
    await Organization.updateOne(
      { _id: createdOrganization._id },
      { $set: { currentPeriodStart: trialStart, currentPeriodEnd: trialEnds, trialEndsAt: trialEnds } },
      { strict: false }
    );

    await addInstituteAddress(slug).catch((err) => console.error('Failed to add institute address:', err));

    let adminCredentialsEmailed = false;
    try {
      await sendMail({
        from: mailFrom('Vidyorbit by Canopux'),
        to: contactEmail,
        subject: `Your Vidyorbit account for ${createdOrganization.name} is ready`,
        html: buildCredentialsEmailHtml(escapeHtml(createdOrganization.name), createdOrganization.slug, createdOrganization.username, escapeHtml(contactPhone), tempPassword, trialEnds)
      });
      adminCredentialsEmailed = true;
    } catch (mailError) {
      console.error('Failed to email admin credentials:', mailError);
    }

    return res.status(201).json({
      success: true,
      organization: {
        id: createdOrganization._id,
        name: createdOrganization.name,
        slug: createdOrganization.slug,
        username: createdOrganization.username
      },
      adminCredentialsEmailed
    });

  } catch (error: any) {
    console.error('Error creating organization:', error);

    if (createdOrganization?._id) {
      await Organization.findByIdAndDelete(createdOrganization._id).catch(() => undefined);
      await Admin.deleteMany({ organizationId: createdOrganization._id }).catch(() => undefined);
      await LandingPage.deleteMany({ organizationId: createdOrganization._id }).catch(() => undefined);
      await Subscription.deleteMany({ organizationId: createdOrganization._id }).catch(() => undefined);
    }

    if (error?.code === 11000) {
      const duplicatedField = Object.keys(error?.keyPattern || error?.keyValue || {})[0];
      const message = duplicatedField === 'username' ? 'Institute code already taken' : 'Slug already taken';
      return res.status(409).json({ success: false, message });
    }

    return res.status(500).json({ success: false, message: 'Server error creating organization' });
  }
};

export const updateOrganizationStatus = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid organization id' });
    }

    if (status !== 'active' && status !== 'suspended') {
      return res.status(400).json({
        success: false,
        message: "status must be 'active' or 'suspended'"
      });
    }

    const organization = await Organization.findByIdAndUpdate(
      id,
      { $set: { status } },
      { returnDocument: 'after' }
    ).select('_id status');

    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    return res.status(200).json({
      success: true,
      organization: { id: organization._id, status: organization.status }
    });

  } catch (error) {
    console.error('Error updating organization status:', error);
    return res.status(500).json({ success: false, message: 'Server error updating organization status' });
  }
};

export const updateOrganizationWebsite = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { enabled } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id) || typeof enabled !== 'boolean') {
      return res.status(400).json({ success: false, message: 'enabled must be true or false' });
    }
    const organization = await Organization.findByIdAndUpdate(id, { $set: { websiteEnabled: enabled } }).select('_id');
    if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });
    return res.status(200).json({ success: true, websiteEnabled: enabled });
  } catch (error) {
    console.error('Error updating website setting:', error);
    return res.status(500).json({ success: false, message: 'Could not change the website setting' });
  }
};

export const updateOrganizationUsername = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { username: rawUsername } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid organization id' });
    }

    if (!rawUsername || typeof rawUsername !== 'string') {
      return res.status(400).json({ success: false, message: 'username is required' });
    }

    const username = normalizeUsername(rawUsername);

    if (!isValidUsernameFormat(username)) {
      return res.status(400).json({ success: false, message: USERNAME_FORMAT_MESSAGE });
    }

    const existing = await nameInUse(username, id);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Institute code already taken' });
    }

    const organization = await Organization.findByIdAndUpdate(
      id,
      { $set: { username } },
      { returnDocument: 'after' }
    ).select('_id username');

    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    return res.status(200).json({
      success: true,
      organization: { id: organization._id, username: organization.username }
    });

  } catch (error: any) {
    console.error('Error updating organization username:', error);
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'Institute code already taken' });
    }
    return res.status(500).json({ success: false, message: 'Server error updating organization username' });
  }
};

export const getOrganizationDetail = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid organization id' });
        }

        const organization: any = await Organization.findById(id).populate('planId').lean();
        if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

        const [billing, adminCount, activeStudentCount, superAdmin] = await Promise.all([
            getOrganizationBillingSnapshot(organization._id),
            Admin.countDocuments({ organizationId: organization._id }),
            Student.countDocuments({ organizationId: organization._id, isActive: true }),
            Admin.findOne({ organizationId: organization._id, role: 'superadmin' })
                .sort({ createdAt: 1 })
                .select('name email phoneNumber'),
        ]);

        return res.status(200).json({
            success: true,
            organization: {
                id: organization._id,
                name: organization.name,
                legalName: organization.legalName || '',
                slug: organization.slug,
                username: organization.username || null,
                status: normalizeStatus(organization.status),
                websiteEnabled: organization.websiteEnabled !== false,
                subscriptionStatus: organization.subscriptionStatus === 'trialing' ? 'active' : organization.subscriptionStatus,
                plan: organization.planId ? serializePlan(organization.planId) : null,
                usage: { currentStudentCount: activeStudentCount },
                primaryContact: organization.primaryContact || null,
                billingContact: organization.billingContact || null,
                address: organization.address || null,
                adminCount,
                superAdmin: superAdmin
                    ? { id: superAdmin._id, name: superAdmin.name, email: superAdmin.email, phoneNumber: superAdmin.phoneNumber }
                    : null,
                createdAt: organization.createdAt,
            },
            billing,
        });
    } catch (error) {
        console.error('Error fetching organization detail:', error);
        return res.status(500).json({ success: false, message: 'Server error fetching organization detail' });
    }
};

export const deleteOrganization = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid organization id' });
    }

    const organization = await Organization.findById(id).select('_id name slug status');
    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    if (organization.status !== 'suspended') {
      return res.status(409).json({
        success: false,
        message: 'Suspend the institute first. Only a suspended institute can be deleted.'
      });
    }

    const confirmSlug = String(req.body?.confirmSlug ?? '').trim().toLowerCase();
    if (confirmSlug !== organization.slug) {
      return res.status(400).json({
        success: false,
        message: 'Confirmation does not match the institute subdomain. Nothing was deleted.'
      });
    }

    const orgId = organization._id;
    const byOrg = { organizationId: orgId };

    await Promise.all([
      Result.deleteMany(byOrg),
      Test.deleteMany(byOrg),
      Attendance.deleteMany(byOrg),
      Notice.deleteMany(byOrg),
      Material.deleteMany(byOrg),
      Otp.deleteMany(byOrg),
      Session.deleteMany(byOrg),
      Student.deleteMany(byOrg),
      Admin.deleteMany(byOrg),
      Stream.deleteMany(byOrg),
      Subject.deleteMany(byOrg),
      TargetExam.deleteMany(byOrg),
      LandingPage.deleteMany(byOrg),
      Invoice.deleteMany(byOrg),
      Subscription.deleteMany(byOrg),
      FeePayment.deleteMany(byOrg),
      StudentFee.deleteMany(byOrg),
      FeeStructure.deleteMany(byOrg),
      Counter.deleteMany({ _id: { $in: [`enrollmentNumber_${String(orgId)}`, `receiptNumber_${String(orgId)}`] } }),
    ]);

    await Organization.deleteOne({ _id: orgId });
    await removeInstituteAddress(organization.slug).catch((err) => console.error('Failed to remove institute address:', err));

    return res.status(200).json({ success: true, message: `"${organization.name}" and all its data were permanently deleted.` });
  } catch (error) {
    console.error('Error deleting organization:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting the institute. The institute still exists; please retry.'
    });
  }
};

export const impersonateOrganizationAdmin = async (req: PlatformAuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid organization id' });
        }
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ success: false, message: 'Server Config Error: JWT_SECRET missing' });
        }

        const organization = await Organization.findById(id).select('_id name slug');
        if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

        const admin = await Admin.findOne({ organizationId: organization._id, role: 'superadmin' }).sort({ createdAt: 1 });
        if (!admin) {
            return res.status(404).json({ success: false, message: 'This organization has no superadmin account to log in as' });
        }

        const token = jwt.sign(
            {
                id: admin._id,
                role: admin.role,
                organizationId: organization._id,
                impersonatedByPlatformAdmin: req.platformUser?.id,
            },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        return res.status(200).json({
            success: true,
            token,
            orgSlug: organization.slug,
            orgName: organization.name,
            admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
        });
    } catch (error) {
        console.error('Error impersonating organization admin:', error);
        return res.status(500).json({ success: false, message: 'Server error generating login-as session' });
    }
};

export default {
  checkSlugAvailability,
  checkUsernameAvailability,
  getAllOrganizations,
  createOrganization,
  updateOrganizationStatus,
  updateOrganizationUsername,
  getOrganizationDetail,
  deleteOrganization,
  impersonateOrganizationAdmin,
};

const addressHandler = (action: (slug: string) => Promise<string>) => async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid organization id' });
    }
    const organization = await Organization.findById(id).select('slug');
    if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

    return res.status(200).json({ success: true, status: await action(organization.slug) });
  } catch (error: any) {
    console.error('Error with institute address:', error);
    return res.status(502).json({ success: false, message: error?.message || 'Could not set up the web address' });
  }
};

export const getOrganizationAddress = addressHandler(getInstituteAddressStatus);
export const setUpOrganizationAddress = addressHandler(setUpInstituteAddress);

export const getAttentionList = async (_req: Request, res: Response) => {
  try {
    const now = new Date();
    const [orgs, subs, counts] = await Promise.all([
      Organization.find({ status: { $ne: 'cancelled' } }).select('_id name slug status').lean(),
      Subscription.find({ status: 'active' }).sort({ startDate: -1, createdAt: -1 }).select('organizationId planSnapshot startDate endDate isTrial').lean(),
      Student.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$organizationId', n: { $sum: 1 } } }]),
    ]);

    const latestSub = new Map<string, any>();
    for (const s of subs) if (!latestSub.has(String(s.organizationId))) latestSub.set(String(s.organizationId), s);
    const studentCount = new Map(counts.map((c: any) => [String(c._id), c.n as number]));

    const rank: Record<string, number> = { blocked: 0, read_only: 1, grace: 2, expiring_soon: 3, active: 4, none: 5 };
    const items = orgs.flatMap((org: any) => {
      const access = planAccessFromSubscription(latestSub.get(String(org._id)) || null, now);
      const activeStudents = studentCount.get(String(org._id)) || 0;
      const usagePercent = access.maxStudents ? Math.round((activeStudents / access.maxStudents) * 100) : null;
      const reasons: string[] = [];
      if (access.state === 'blocked') reasons.push('Closed: plan not renewed');
      else if (access.state === 'read_only') reasons.push('View only: plan not renewed');
      else if (access.state === 'grace') reasons.push('Plan ended, in grace days');
      else if (access.state === 'expiring_soon') reasons.push(access.isTrial ? 'Trial ending soon' : 'Plan ending soon');
      else if (access.isTrial && access.state === 'active') reasons.push('On free trial');
      if (usagePercent !== null && usagePercent >= 90) reasons.push(usagePercent >= 100 ? 'Student limit reached' : 'Near student limit');
      if (!reasons.length) return [];
      return [{
        id: String(org._id),
        name: org.name,
        slug: org.slug,
        suspended: org.status === 'suspended',
        state: access.state,
        isTrial: access.isTrial,
        planName: access.planName,
        endDate: access.endDate,
        readOnlyFrom: access.readOnlyFrom,
        blockedFrom: access.blockedFrom,
        daysLeft: access.daysLeft,
        activeStudents,
        maxStudents: access.maxStudents,
        usagePercent,
        reasons,
      }];
    });

    items.sort((a, b) => (rank[a.state] - rank[b.state]) || (a.daysLeft - b.daysLeft));
    return res.status(200).json({ success: true, items });
  } catch (error) {
    console.error('Error building attention list:', error);
    return res.status(500).json({ success: false, message: 'Server error building attention list' });
  }
};
