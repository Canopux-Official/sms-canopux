import express from 'express';
import verifyPlatformAuth from '../../middlewares/verifyPlatformAuth';
import {
  getAllOrganizations,
  checkSlugAvailability,
  checkUsernameAvailability,
  createOrganization,
  updateOrganizationStatus,
  updateOrganizationUsername,
  updateOrganizationWebsite,
  getOrganizationDetail,
  deleteOrganization,
  impersonateOrganizationAdmin,
  getOrganizationAddress,
  setUpOrganizationAddress,
  getAttentionList,
} from '../../controllers/platform/organizationController';
import { assignPlan } from '../../controllers/platform/subscriptionController';
import { createManualInvoice, listInvoicesForOrganization } from '../../controllers/platform/invoiceController';

import { oneAtATime } from '../../utils/lock';

const oneNameAtATime = oneAtATime(() => 'institute-names');

const router = express.Router();

router.get('/', verifyPlatformAuth, getAllOrganizations);
router.get('/attention', verifyPlatformAuth, getAttentionList);
router.get('/check-slug', verifyPlatformAuth, checkSlugAvailability);
router.get('/check-username', verifyPlatformAuth, checkUsernameAvailability);
router.post('/', verifyPlatformAuth, oneNameAtATime, createOrganization);
router.get('/:id', verifyPlatformAuth, getOrganizationDetail);
router.patch('/:id/status', verifyPlatformAuth, updateOrganizationStatus);
router.patch('/:id/username', verifyPlatformAuth, oneNameAtATime, updateOrganizationUsername);
router.patch('/:id/website', verifyPlatformAuth, updateOrganizationWebsite);
router.post('/:id/subscription', verifyPlatformAuth, oneAtATime((req) => `plan:${req.params.id}`), assignPlan);
router.get('/:id/address', verifyPlatformAuth, getOrganizationAddress);
router.post('/:id/address', verifyPlatformAuth, setUpOrganizationAddress);
router.get('/:id/invoices', verifyPlatformAuth, listInvoicesForOrganization);
router.post('/:id/invoices', verifyPlatformAuth, createManualInvoice);
router.delete('/:id', verifyPlatformAuth, deleteOrganization);
router.post('/:id/login-as', verifyPlatformAuth, impersonateOrganizationAdmin);

export default router;
