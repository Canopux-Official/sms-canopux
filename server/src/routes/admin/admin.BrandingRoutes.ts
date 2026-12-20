


import { Router } from 'express';
import { getBranding, updateBranding } from '../../controllers/BrandingAdminController';
import verifyAuth from '../../middlewares/verifyAuth';
import requireSuperAdmin from '../../middlewares/requireSuperAdmin';

const router = Router();

router.get('/', verifyAuth, requireSuperAdmin, getBranding);
router.put('/', verifyAuth, requireSuperAdmin, updateBranding);


export default router;
