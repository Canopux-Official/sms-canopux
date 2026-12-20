// import { Request, Response, NextFunction } from 'express';
// import jwt from 'jsonwebtoken';
// import Student from '../models/Student';

// export interface AuthRequest extends Request {
//   user?: {
//     id: string;
//     role: 'student' | 'admin' | 'superadmin';
//     organizationId: string;
//     currentClass?: string;
//   };
// }

// const verifyAuth = async (
//   req: AuthRequest,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//   try {
//     const authHeader = req.headers.authorization;

//     if (!authHeader) {
//       res.status(401).json({
//         success: false,
//         message: "Access Denied: No Authorization Header"
//       });
//       return;
//     }

//     if (!authHeader.startsWith("Bearer ")) {
//       res.status(401).json({
//         success: false,
//         message: "Access Denied: Invalid Token Format"
//       });
//       return;
//     }

//     const token = authHeader.split(" ")[1];

//     if (!token) {
//       res.status(401).json({
//         success: false,
//         message: "Access Denied: Token Missing"
//       });
//       return;
//     }

//     if (!process.env.JWT_SECRET) {
//       throw new Error("JWT_SECRET missing");
//     }

//     const decoded = jwt.verify(
//       token,
//       process.env.JWT_SECRET
//     ) as AuthRequest["user"];

//     if (!decoded) {
//       res.status(401).json({
//         success: false,
//         message: "Invalid Token"
//       });
//       return;
//     }

//     if (decoded.role === "student") {
//       const student = await Student.findById(decoded.id).select("isActive");

//       if (!student) {
//         res.status(401).json({
//           success: false,
//           message: "Session expired. Please login again."
//         });
//         return;
//       }

//       if (student.isActive === false) {
//         res.status(403).json({
//           success: false,
//           message:
//             "Access Denied: Your account has been deactivated. Contact admin."
//         });
//         return;
//       }
//     }

//     req.user = decoded;
//     next();

//   } catch (error) {
//     res.status(401).json({
//       success: false,
//       message: "Invalid or Expired Token"
//     });
//   }
// };

// export default verifyAuth;





import { SUSPENDED_MESSAGE } from '../utils/support';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin';
import Student from '../models/Student';
import Organization from '../models/Organization';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'student' | 'admin' | 'superadmin';
    organizationId: string;
    currentClass?: string;
    impersonatedByPlatformAdmin?: string;
  };
}

/**
 * Checks that a token's institute and account may still use the app. A token only proves who
 * someone was when it was issued, so this runs on every request and every token refresh.
 * Returns null when access is fine.
 */
export const getAccessBlock = async (
  user: NonNullable<AuthRequest["user"]>
): Promise<{ status: number; message: string } | null> => {
  const isStudent = user.role === "student";
  // Looked up together: this runs before every request, so one wait instead of two
  const [organization, student, adminStillValid] = await Promise.all([
    user.organizationId ? Organization.findById(user.organizationId).select("status") : null,
    isStudent ? Student.findById(user.id).select("isActive") : null,
    user.role === "student" ? null : Admin.exists({ _id: user.id, role: user.role, organizationId: user.organizationId }),
  ]);

  if (!organization) {
    return { status: 401, message: "Session expired. This institute no longer exists." };
  }

  // Canopux support can still open a suspended institute through "login as"
  if (organization.status === "suspended" && !user.impersonatedByPlatformAdmin) {
    return { status: 403, message: SUSPENDED_MESSAGE };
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

  return adminStillValid ? null : { status: 401, message: "Session expired. Please login again." };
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

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    ) as AuthRequest["user"];

    if (!decoded) {
      res.status(401).json({
        success: false,
        message: "Invalid Token"
      });
      return;
    }

    const block = await getAccessBlock(decoded);
    if (block) {
      res.status(block.status).json({ success: false, message: block.message });
      return;
    }

    req.user = decoded;
    next();

  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or Expired Token"
    });
  }
};

export default verifyAuth;