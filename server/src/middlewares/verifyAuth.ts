import { SUSPENDED_MESSAGE } from '../utils/support';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin';
import Student from '../models/Student';
import Organization from '../models/Organization';
import { PLAN_BLOCKED, PLAN_READ_ONLY, blockedMessage, getPlanAccess, isWriteMethod, readOnlyMessage } from '../services/planAccess';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'student' | 'admin' | 'superadmin';
    organizationId: string;
    currentClass?: string;
    impersonatedByPlatformAdmin?: string;
    typ?: string;
  };
}

export interface AccessBlock {
  status: number;
  message: string;
  code?: string;
}

export const getAccessBlock = async (
  user: NonNullable<AuthRequest["user"]>,
  method = "GET"
): Promise<AccessBlock | null> => {
  const isStudent = user.role === "student";
  const [organization, student, adminStillValid, plan] = await Promise.all([
    user.organizationId ? Organization.findById(user.organizationId).select("status").lean() : null,
    isStudent ? Student.findOne({ _id: user.id, organizationId: user.organizationId }).select("isActive").lean() : null,
    user.role === "student" ? null : Admin.exists({ _id: user.id, role: user.role, organizationId: user.organizationId }),
    user.organizationId && !user.impersonatedByPlatformAdmin ? getPlanAccess(user.organizationId) : null,
  ]);

  if (!organization) {
    return { status: 401, message: "Session expired. This institute no longer exists." };
  }

  if (organization.status === "suspended" && !user.impersonatedByPlatformAdmin) {
    return { status: 403, message: SUSPENDED_MESSAGE };
  }

  if (plan?.state === "blocked") {
    return { status: 403, message: blockedMessage(user.role), code: PLAN_BLOCKED };
  }

  if (isStudent) {
    if (!student) {
      return { status: 401, message: "Session expired. Please login again." };
    }
    if (student.isActive === false) {
      return { status: 403, message: "Access Denied: Your account has been deactivated. Contact admin." };
    }
    return null;
  }

  if (!adminStillValid) return { status: 401, message: "Session expired. Please login again." };

  if (plan?.state === "read_only" && isWriteMethod(method)) {
    return { status: 403, message: readOnlyMessage(plan), code: PLAN_READ_ONLY };
  }

  return null;
};

const verifyAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({
        success: false,
        message: "Access Denied: No Authorization Header"
      });
      return;
    }

    if (!authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Access Denied: Invalid Token Format"
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Access Denied: Token Missing"
      });
      return;
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET missing");
    }

    let decoded: AuthRequest["user"];
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }) as AuthRequest["user"];
    } catch {
      decoded = undefined;
    }

    if (!decoded || decoded.typ === 'refresh') {
      res.status(401).json({ success: false, message: "Invalid or Expired Token" });
      return;
    }

    const isAuthRoute = req.originalUrl.startsWith("/auth/");
    const block = await getAccessBlock(decoded, isAuthRoute ? "GET" : req.method);
    if (block) {
      res.status(block.status).json({ success: false, message: block.message, code: block.code });
      return;
    }

    req.user = decoded;
    next();

  } catch (error) {
    console.error('Auth check failed:', error);
    res.status(503).json({ success: false, message: "Could not check your login. Please try again." });
  }
};

export default verifyAuth;
