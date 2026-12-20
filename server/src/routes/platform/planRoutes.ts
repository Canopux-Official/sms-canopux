import express from 'express';
import verifyPlatformAuth from '../../middlewares/verifyPlatformAuth';
import { createPlan, deletePlan, listPlans, updatePlan } from '../../controllers/platform/planController';

const router = express.Router();

router.get('/', verifyPlatformAuth, listPlans);
router.post('/', verifyPlatformAuth, createPlan);
router.patch('/:id', verifyPlatformAuth, updatePlan);
router.delete('/:id', verifyPlatformAuth, deletePlan);

export default router;
