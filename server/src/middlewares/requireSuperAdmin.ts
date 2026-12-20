import { Response, NextFunction } from 'express';
import { AuthRequest } from './verifyAuth';

const requireSuperAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (req.user?.role !== 'superadmin') {
        res.status(403).json({ success: false, message: 'Forbidden: SuperAdmin access required.' });
        return;
    }
    next();
};

export default requireSuperAdmin;
