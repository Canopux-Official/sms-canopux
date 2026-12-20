import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import PlatformAdmin from '../models/PlatformAdmin';

export interface PlatformAuthRequest extends Request {
  platformUser?: {
    id: string;
    role: 'platform-superadmin';
    name?: string;
    email?: string;
  };
}

const verifyPlatformAuth = async (
  req: PlatformAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        success: false,
        message: 'Access Denied: No Authorization Header'
      });
      return;
    }

    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access Denied: Invalid Token Format'
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access Denied: Token Missing'
      });
      return;
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET missing');
    }

    let decoded: PlatformAuthRequest['platformUser'];
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }) as PlatformAuthRequest['platformUser'];
    } catch {
      res.status(401).json({ success: false, message: 'Invalid or Expired Token' });
      return;
    }

    if (!decoded || decoded.role !== 'platform-superadmin') {
      res.status(403).json({ success: false, message: 'Forbidden: Platform admin access required' });
      return;
    }

    if (!await PlatformAdmin.exists({ _id: decoded.id })) {
      res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
      return;
    }

    req.platformUser = decoded;
    next();

  } catch (error) {
    console.error('Platform auth check failed:', error);
    res.status(503).json({ success: false, message: 'Could not check your login. Please try again.' });
  }
};

export default verifyPlatformAuth;
