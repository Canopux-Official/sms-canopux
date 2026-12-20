import express from 'express';
import verifyAuth from '../../middlewares/verifyAuth';
import { downloadMyInvoicePdf, getBillingSummary, listMyInvoices } from '../../controllers/billingController';

const router = express.Router();

router.get('/summary', verifyAuth, getBillingSummary);
router.get('/invoices', verifyAuth, listMyInvoices);
router.get('/invoices/:id/pdf', verifyAuth, downloadMyInvoicePdf);

export default router;
