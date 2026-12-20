import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import PlatformAdmin from '../../models/PlatformAdmin';
import { TOO_MANY_LOGINS, clearLoginAttempts, isLoginBlocked } from '../../utils/loginLimit';

export const platformLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server Config Error: JWT_SECRET missing'
      });
    }

    const loginEmail = String(email).toLowerCase().trim();
    const account = `platform:${loginEmail}`;
    const ip = req.ip || 'unknown';
    if (await isLoginBlocked(ip, account)) {
      return res.status(429).json({ success: false, message: TOO_MANY_LOGINS });
    }

    const admin = await PlatformAdmin.findOne({ email: loginEmail });

    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(String(password), admin.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    await clearLoginAttempts(ip, account);

    const token = jwt.sign(
      {
        id: admin._id,
        role: 'platform-superadmin',
        name: admin.name,
        email: admin.email
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'platform-superadmin'
      }
    });

  } catch (error) {
    console.error('Platform login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

export default { platformLogin };
