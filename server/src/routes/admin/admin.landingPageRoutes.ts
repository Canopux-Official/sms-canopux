import express from 'express';
import verifyAuth from '../../middlewares/verifyAuth';
import { requirePermission } from '../../middlewares/requirePermission';
import landingPageController from '../../controllers/landingPageController';
import { getAllStudentProfiles } from '../../controllers/studentController';

const router = express.Router();

// Update landing page content (Admin)
router.post('/update', verifyAuth, requirePermission('landingPage'), landingPageController.updateLandingPage);
// Student photos to pick from in the landing page editor
router.get('/getAllStudentProfiles', verifyAuth, requirePermission('landingPage'), getAllStudentProfiles);

export default router;
