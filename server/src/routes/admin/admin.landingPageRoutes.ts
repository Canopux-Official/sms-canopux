import express from 'express';
import verifyAuth from '../../middlewares/verifyAuth';
import { requirePermission } from '../../middlewares/requirePermission';

import landingPageController from '../../controllers/landingPageController';
import { getAllStudentProfiles } from '../../controllers/studentController';
import { imageUpload } from '../../middlewares/multer';

const router = express.Router();

router.post(
    '/update',
    verifyAuth,
    requirePermission('landingPage'),
    imageUpload.single('heroImage'),
    landingPageController.updateLandingPage
);

router.post(
    '/upload-image',
    verifyAuth,
    requirePermission('landingPage'),
    imageUpload.single('image'),
    landingPageController.uploadLandingImage
);

router.delete(
    '/delete-image',
    verifyAuth,
    requirePermission('landingPage'),
    landingPageController.deleteLandingImage
);

router.get(
    '/getAllStudentProfiles',
    verifyAuth,
    requirePermission('landingPage'),
    getAllStudentProfiles
);

export default router;
