import crypto from 'crypto';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import Session from '../models/Session';

const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
});

export const hashToken = (token: string): string => crypto.createHash('sha256').update(token).digest('hex');

export const signAccessToken = (payload: object): string =>
  jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15m' });

export const startSession = async (
  req: Request,
  res: Response,
  userType: 'Student' | 'Admin',
  payload: { id: any; role: string; organizationId: any; currentClass?: string }
): Promise<string> => {
  const refreshToken = jwt.sign(
    { ...payload, typ: 'refresh', jti: crypto.randomUUID() },
    process.env.JWT_SECRET as string,
    { expiresIn: '7d' }
  );

  await Session.create({
    userId: payload.id,
    userType,
    organizationId: payload.organizationId,
    refreshToken: hashToken(refreshToken),
    userAgent: String(req.headers['user-agent'] || 'unknown').slice(0, 300),
    ipAddress: req.ip || 'unknown',
    expiresAt: new Date(Date.now() + REFRESH_MS),
  });

  res.cookie('refreshToken', refreshToken, { ...cookieOptions(), maxAge: REFRESH_MS });
  return signAccessToken(payload);
};

export const clearSessionCookie = (res: Response): void => {
  res.clearCookie('refreshToken', cookieOptions());
};

export const endSessions = async (userId: any, keepToken?: string): Promise<void> => {
  await Session.deleteMany({ userId, ...(keepToken ? { refreshToken: { $ne: hashToken(keepToken) } } : {}) });
};
