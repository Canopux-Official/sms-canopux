import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Student from '../../models/Student';
import Admin from '../../models/Admin';
import Session from '../../models/Session';
import Organization from '../../models/Organization';
import { sendOtp, verifyOtp, resendOtp } from '../../controllers/otpController';
import { changePassword } from '../../controllers/studentController';
import verifyAuth, { AuthRequest, getAccessBlock } from '../../middlewares/verifyAuth';
import resolveTenant, { TenantRequest } from '../../middlewares/resolveTenant';
import { PLAN_BLOCKED, blockedMessage, getPlanAccess } from '../../services/planAccess';
import { TOO_MANY_LOGINS, clearLoginAttempts, isLoginBlocked } from '../../utils/loginLimit';
import { clearSessionCookie, hashToken, signAccessToken, readRefreshToken, startSession } from '../../utils/sessions';

const router = express.Router();

const otpStatus = (message: string) => (/wait/i.test(message) ? 429 : 500);

router.post('/getLoggedInUser', resolveTenant, async (req: TenantRequest, res): Promise<any> => {
    try {
        const { role } = req.body ?? {};
        const isAdmin = role === 'admin' || role === 'superadmin';
        const loginId = String((isAdmin ? req.body?.phoneNumber : req.body?.enrollmentNumber) ?? '').trim();
        const password = String(req.body?.password ?? '');

        if (!loginId || !password) {
            return res.status(400).json({ success: false, message: 'Please fill in your login details.' });
        }

        const account = `${req.organizationId}:${isAdmin ? role : 'student'}:${loginId.toLowerCase().slice(0, 60)}`;
        const ip = req.ip || 'unknown';
        if (await isLoginBlocked(ip, account)) {
            return res.status(429).json({ success: false, message: TOO_MANY_LOGINS });
        }

        const user: any = isAdmin
            ? await Admin.findOne({ phoneNumber: loginId, role, organizationId: req.organizationId })
            : await Student.findOne({ enrollmentNumber: loginId, organizationId: req.organizationId });

        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(401).json({
                success: false,
                message: isAdmin ? 'Wrong phone number or password.' : 'Wrong enrollment number or password.'
            });
        }

        if (!isAdmin && !user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Access Denied: Your account has been deactivated. Please contact the administrator.'
            });
        }

        await clearLoginAttempts(ip, account);

        const plan = await getPlanAccess(req.organizationId);
        if (plan.state === 'blocked') {
            return res.status(403).json({ success: false, message: blockedMessage(isAdmin ? role : 'student'), code: PLAN_BLOCKED });
        }

        if (!user.email) {
            const tokens = await startSession(req, res, 'Student', {
                id: user._id, role: 'student', organizationId: user.organizationId, currentClass: user.currentClass
            });
            return res.status(200).json({
                success: true,
                message: 'Login Successful (No email linked)',
                email: null,
                ...tokens
            });
        }

        const otpResponse = await sendOtp(user.email, user._id, isAdmin ? 'admin' : 'student', req.organizationId as string);
        if (!otpResponse.success) {
            return res.status(otpStatus(otpResponse.message)).json(otpResponse);
        }

        return res.status(200).json({
            success: true,
            message: 'Credentials verified. OTP sent to email.',
            email: user.email,
            ...(isAdmin ? {} : { enrollmentNumber: user.enrollmentNumber }),
            authToken: null
        });
    } catch (error) {
        console.error("Server Error:", error);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
});

router.post('/resendOtp', resolveTenant, async (req: TenantRequest, res): Promise<any> => {
    const result = await resendOtp(String(req.body?.email ?? ''), req.organizationId as string);
    return res
        .status(result.success ? 200 : otpStatus(result.message))
        .json({ success: result.success, message: result.message });
});

router.post('/verifyOtp', resolveTenant, async (req: TenantRequest, res): Promise<any> => {
    try {
        const result = await verifyOtp(String(req.body?.email ?? ''), String(req.body?.otp ?? '').replace(/\D/g, ''), req.organizationId as string);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: result.message,
                remainingAttempts: result.remainingAttempts
            });
        }

        const account = { _id: result.userId, organizationId: req.organizationId };
        const isAdmin = result.onModel === 'admin';
        const user: any = isAdmin ? await Admin.findOne(account) : await Student.findOne({ ...account, isActive: true });

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const tokens = await startSession(req, res, isAdmin ? 'Admin' : 'Student', isAdmin
            ? { id: user._id, role: user.role, organizationId: user.organizationId }
            : { id: user._id, role: 'student', organizationId: user.organizationId, currentClass: user.currentClass });

        return res.status(200).json({
            success: true,
            message: 'OTP verified successfully',
            email: user.email,
            ...tokens
        });
    } catch (error) {
        console.error("Server Error:", error);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
});

router.get('/verifyToken', verifyAuth, async (req: AuthRequest, res): Promise<any> => {
    try {
        const { id, role } = req.user!;

        let userExists = null;

        if (role === 'admin' || role === 'superadmin') {
            userExists = await Admin.findById(id).select('-password');
        } else if (role === 'student') {
            userExists = await Student.findById(id).select('-password');
        }

        if (!userExists) {
            return res.status(404).json({ success: false, message: 'User record not found. Please login again.' });
        }

        const organization = userExists.organizationId
            ? await Organization.findById(userExists.organizationId)
                .select('name slug username branding.logoUrl websiteEnabled')
                .lean()
            : null;

        return res.status(200).json({
            success: true,
            user: userExists,
            role: role,
            organization: organization
                ? {
                    _id: organization._id,
                    name: organization.name,
                    slug: organization.slug,
                    code: organization.username || organization.slug,
                    logoUrl: organization.branding?.logoUrl,
                    websiteEnabled: organization.websiteEnabled !== false,
                }
                : null,
        });

    } catch (error) {
        console.error("Token Verification Error:", error);
        return res.status(500).json({ success: false, message: 'Server Error during verification' });
    }
});

router.post('/changePassword', verifyAuth, changePassword);

router.post('/refresh', async (req, res) => {
    const refreshToken = readRefreshToken(req);
    if (!refreshToken) {
        return res.status(401).json({ success: false, message: 'No refresh token provided' });
    }

    let decoded: any;
    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_SECRET as string, { algorithms: ['HS256'] });
    } catch {
        return res.status(403).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    const session = await Session.exists({ refreshToken: hashToken(refreshToken), userId: decoded.id });
    if (!session) {
        return res.status(403).json({ success: false, message: 'Session expired or invalidated' });
    }

    const block = await getAccessBlock(decoded);
    if (block) {
        return res.status(403).json({ success: false, message: block.message, code: block.code });
    }

    return res.status(200).json({
        success: true,
        authToken: signAccessToken({
            id: decoded.id, role: decoded.role, organizationId: decoded.organizationId, currentClass: decoded.currentClass
        })
    });
});

router.post('/logout', async (req, res) => {
    const refreshToken = readRefreshToken(req);
    if (refreshToken) {
        await Session.deleteOne({ refreshToken: hashToken(refreshToken) });
    }
    clearSessionCookie(res);
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export default router;
