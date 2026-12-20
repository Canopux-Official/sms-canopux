import crypto from 'crypto';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import Session from '../models/Session';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEB_DAYS = 7;
const APP_DAYS = 60;
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost'];

export const isPhoneApp = (req: Request): boolean => APP_ORIGINS.includes(String(req.headers.origin));

export const readRefreshToken = (req: Request): string =>
  String((isPhoneApp(req) ? req.headers['x-refresh-token'] : req.cookies?.refreshToken) ?? '');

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
): Promise<{ authToken: string; refreshToken?: string }> => {
  const onPhone = isPhoneApp(req);
  const days = onPhone ? APP_DAYS : WEB_DAYS;
  const refreshToken = jwt.sign(
    { ...payload, typ: 'refresh', jti: crypto.randomUUID() },
    process.env.JWT_SECRET as string,
    { expiresIn: `${days}d` }
  );

  await Session.create({
    userId: payload.id,
    userType,
    organizationId: payload.organizationId,
    refreshToken: hashToken(refreshToken),
    userAgent: String(req.headers['user-agent'] || 'unknown').slice(0, 300),
    ipAddress: req.ip || 'unknown',
    expiresAt: new Date(Date.now() + days * DAY_MS),
  });

  const authToken = signAccessToken(payload);
  if (onPhone) return { authToken, refreshToken };
  res.cookie('refreshToken', refreshToken, { ...cookieOptions(), maxAge: days * DAY_MS });
  return { authToken };
};

export const clearSessionCookie = (res: Response): void => {
  res.clearCookie('refreshToken', cookieOptions());
};

export const endSessions = async (userId: any, keepToken?: string): Promise<void> => {
  await Session.deleteMany({ userId, ...(keepToken ? { refreshToken: { $ne: hashToken(keepToken) } } : {}) });
};
