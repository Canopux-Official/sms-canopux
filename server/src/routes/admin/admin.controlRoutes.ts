import express from 'express';
import verifyAuth, { AuthRequest } from '../../middlewares/verifyAuth';
import requireSuperAdmin from '../../middlewares/requireSuperAdmin';
import Admin from '../../models/Admin';
import bcrypt from 'bcryptjs';
import { oneAtATime } from '../../utils/lock';
import { FAIR_USE, fairUseBlock } from '../../utils/fairUse';
import { endSessions } from '../../utils/sessions';
import Organization from '../../models/Organization';
import { mailFrom, sendMail } from '../../config/mailer';
import { emailBrandFooter, emailLoginGuide, escapeHtml } from '../../utils/emailBrand';

const router = express.Router();

const MIN_PASSWORD_LENGTH = 6;
const SHORT_PASSWORD_MESSAGE = `Password must have at least ${MIN_PASSWORD_LENGTH} characters.`;
const LAST_SUPER_ADMIN_MESSAGE = 'Your institute must always have at least one Super Admin.';

const oneAdminChangeAtATime = oneAtATime((req) => `admins:${req.user.organizationId}`);

const isLastSuperAdmin = async (admin: { _id: any; role: string }, organizationId: any) =>
    admin.role === 'superadmin' && !await Admin.exists({ organizationId, role: 'superadmin', _id: { $ne: admin._id } });

const staffWelcomeEmail = (orgName: string, slug: string, code: string, name: string, phoneNumber: string, role: string) => `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #2E7D32; padding: 30px 20px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 600;">${orgName}</h1>
        <p style="color: #E8F5E9; margin: 5px 0 0; font-size: 14px;">Your staff login is ready</p>
      </div>
      <div style="padding: 30px; color: #333333; font-size: 15px; line-height: 1.6;">
        <p style="margin-top: 0;">Hello ${name},</p>
        <p>You can now log in to ${orgName}. Choose <strong>${role}</strong> on the login page and use your phone number <strong>${phoneNumber}</strong>.</p>
        <p style="margin-bottom: 0;">For safety the password is not in this email. Please ask the person who added you.</p>
      </div>
${emailLoginGuide(slug, code)}
${emailBrandFooter}
    </div>`;

const welcomeStaff = async (admin: { name: string; email: string; phoneNumber: string; role: string }, organizationId: unknown) => {
    const org = await Organization.findById(organizationId).select('name slug username').lean();
    if (!org) return;
    await sendMail({
        from: mailFrom(org.name),
        to: admin.email,
        subject: `Your staff login for ${org.name}`,
        html: staffWelcomeEmail(
            escapeHtml(org.name), org.slug, org.username || org.slug, escapeHtml(admin.name), escapeHtml(admin.phoneNumber),
            admin.role === 'superadmin' ? 'Super Admin' : 'Admin'
        ),
    });
};

router.get('/getAllAdmins', verifyAuth, requireSuperAdmin, async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        const admins = await Admin.find({ role: { $in: ['admin', 'superadmin'] }, organizationId: req.user?.organizationId }).select('-password');
        res.status(200).json({ success: true, count: admins.length, admins });
    } catch (error) {
        console.error("Error fetching admins:", error);
        res.status(500).json({ success: false, message: 'Failed to fetch admins.', error });
    }
});

router.put('/updatePermissions/:id', verifyAuth, requireSuperAdmin, async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { permissions } = req.body;

        if (!permissions) {
            res.status(400).json({ success: false, message: 'Permissions object required.' });
            return;
        }

        const updatedAdmin = await Admin.findOneAndUpdate(
            { _id: id, role: { $in: ['admin', 'superadmin'] }, organizationId: req.user?.organizationId },
            { $set: { permissions } },
            { returnDocument: 'after' }
        ).select('-password');

        if (!updatedAdmin) {
            res.status(404).json({ success: false, message: 'Admin not found or invalid role.' });
            return;
        }

        res.status(200).json({ success: true, message: 'Permissions updated successfully.', admin: updatedAdmin });
    } catch (error) {
        console.error("Error updating permissions:", error);
        res.status(500).json({ success: false, message: 'Failed to update permissions.', error });
    }
});

router.post('/addAdmin', verifyAuth, requireSuperAdmin, async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        const { name, phoneNumber, email, password, role, permissions } = req.body;

        if (!name || !phoneNumber || !email || !password || !role) {
            res.status(400).json({ success: false, message: 'All fields are required.' });
            return;
        }

        if (String(password).length < MIN_PASSWORD_LENGTH) {
            res.status(400).json({ success: false, message: SHORT_PASSWORD_MESSAGE });
            return;
        }

        const existingAdmin = await Admin.findOne({
            $or: [{ email }, { phoneNumber }],
            organizationId: req.user?.organizationId
        });

        if (existingAdmin) {
            res.status(400).json({ success: false, message: 'An admin with this email or phone number already exists.' });
            return;
        }

        const adminLimit = await fairUseBlock(Admin, req.user?.organizationId, FAIR_USE.admins, 'admins');
        if (adminLimit) {
            res.status(403).json({ success: false, message: adminLimit });
            return;
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(String(password), salt);

        const newAdmin = new Admin({
            name,
            phoneNumber,
            email,
            password: hashedPassword,
            role,
            permissions: permissions || undefined,
            organizationId: req.user?.organizationId
        });

        await newAdmin.save();
        await welcomeStaff(newAdmin, req.user?.organizationId).catch((error) => console.error('Failed to email new staff:', error));
        res.status(201).json({ success: true, message: 'Admin created successfully.', admin: newAdmin });
    } catch (error) {
        console.error("Error creating admin:", error);
        res.status(500).json({ success: false, message: 'Failed to create admin.', error });
    }
});

router.put('/updateAdmin/:id', verifyAuth, requireSuperAdmin, oneAdminChangeAtATime, async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, phoneNumber, email, role, password } = req.body;

        const admin = await Admin.findOne({ _id: id, organizationId: req.user?.organizationId });
        if (!admin) {
            res.status(404).json({ success: false, message: 'Admin not found.' });
            return;
        }

        const existingAdmin = await Admin.findOne({
            _id: { $ne: id },
            $or: [{ email }, { phoneNumber }],
            organizationId: req.user?.organizationId
        });

        if (existingAdmin) {
            res.status(400).json({ success: false, message: 'An admin with this email or phone number already exists.' });
            return;
        }

        if (role && role !== admin.role && id === req.user?.id) {
            res.status(400).json({ success: false, message: 'You cannot change your own role.' });
            return;
        }

        if (role && role !== 'superadmin' && await isLastSuperAdmin(admin, req.user?.organizationId)) {
            res.status(409).json({ success: false, message: LAST_SUPER_ADMIN_MESSAGE });
            return;
        }

        if (password && String(password).length < MIN_PASSWORD_LENGTH) {
            res.status(400).json({ success: false, message: SHORT_PASSWORD_MESSAGE });
            return;
        }

        const mustLoginAgain = Boolean(password) || (role && role !== admin.role);

        if (name) admin.name = name;
        if (phoneNumber) admin.phoneNumber = phoneNumber;
        if (email) admin.email = email;
        if (role) admin.role = role;

        if (password) {
            const salt = await bcrypt.genSalt(10);
            admin.password = await bcrypt.hash(String(password), salt);
        }

        if (admin.role === 'superadmin') {
            admin.permissions = {
                students: true, streams: true, targetExams: true,
                subjects: true, session: true, upload: true,
                notice: true, attendance: true, marks: true,
                landingPage: true, fees: true
            };
        }

        await admin.save();
        if (mustLoginAgain) await endSessions(admin._id);
        res.status(200).json({ success: true, message: 'Admin updated successfully.', admin });
    } catch (error) {
        console.error("Error updating admin:", error);
        res.status(500).json({ success: false, message: 'Failed to update admin.', error });
    }
});

router.delete('/deleteAdmin/:id', verifyAuth, requireSuperAdmin, oneAdminChangeAtATime, async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        const { id } = req.params;

        if (id === req.user?.id) {
            res.status(400).json({ success: false, message: 'You cannot delete yourself.' });
            return;
        }

        const target = await Admin.findOne({ _id: id, organizationId: req.user?.organizationId }).select('role').lean();
        if (target && await isLastSuperAdmin(target, req.user?.organizationId)) {
            res.status(409).json({ success: false, message: LAST_SUPER_ADMIN_MESSAGE });
            return;
        }

        const deletedAdmin = await Admin.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });

        if (!deletedAdmin) {
            res.status(404).json({ success: false, message: 'Admin not found.' });
            return;
        }

        await endSessions(deletedAdmin._id);
        res.status(200).json({ success: true, message: 'Admin deleted successfully.' });
    } catch (error) {
        console.error("Error deleting admin:", error);
        res.status(500).json({ success: false, message: 'Failed to delete admin.', error });
    }
});

export default router;
