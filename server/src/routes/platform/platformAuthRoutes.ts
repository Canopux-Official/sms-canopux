import express from 'express';
import { platformLogin } from '../../controllers/platform/platformAuthController';

const router = express.Router();

router.post('/login', platformLogin);

export default router;
