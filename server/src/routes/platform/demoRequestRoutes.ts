import express from 'express';
import { deleteDemoRequest, listDemoRequests, updateDemoRequest } from '../../controllers/platform/demoRequestController';
import verifyPlatformAuth from '../../middlewares/verifyPlatformAuth';

const router = express.Router();

router.get('/', verifyPlatformAuth, listDemoRequests);
router.patch('/:id', verifyPlatformAuth, updateDemoRequest);
router.delete('/:id', verifyPlatformAuth, deleteDemoRequest);

export default router;
