import express from 'express';
import verifyPlatformAuth from '../../middlewares/verifyPlatformAuth';
import {
  downloadInvoicePdf,
  getInvoice,
  deleteInvoicePayment,
  issueInvoice,
  markInvoicePaid,
  markInvoiceUnpaid,
  recordBulkPayment,
  updateInvoice,
  voidInvoice,
} from '../../controllers/platform/invoiceController';

const router = express.Router();

router.get('/:id', verifyPlatformAuth, getInvoice);
router.patch('/:id', verifyPlatformAuth, updateInvoice);
router.post('/:id/issue', verifyPlatformAuth, issueInvoice);
router.post('/:id/mark-paid', verifyPlatformAuth, markInvoicePaid);
router.post('/bulk-payment', verifyPlatformAuth, recordBulkPayment);
router.post('/:id/mark-unpaid', verifyPlatformAuth, markInvoiceUnpaid);
router.delete('/:id/payments/:paymentId', verifyPlatformAuth, deleteInvoicePayment);
router.post('/:id/void', verifyPlatformAuth, voidInvoice);
router.get('/:id/pdf', verifyPlatformAuth, downloadInvoicePdf);

export default router;
