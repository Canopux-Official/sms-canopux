import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Invoice from '../../models/Invoice';
import Organization from '../../models/Organization';
import Subscription from '../../models/Subscription';
import { createInvoiceDocument, serializeInvoice } from '../../services/billingService';
import { PAYMENT_EPSILON, computeInvoiceTotals, invoiceAmountPaid, invoiceBalanceDue, roundMoney, syncInvoicePaymentState } from '../../utils/billing';
import { renderInvoicePdf } from '../../utils/invoicePdf';
import { isBlank, parseDate } from '../../utils/parseInput';

const changedMeanwhile = (error: unknown, res: Response): boolean => {
    if (!(error instanceof mongoose.Error.VersionError)) return false;
    res.status(409).json({ success: false, message: 'This invoice was just changed. Please refresh and try again.' });
    return true;
};

const isValidId = (id: string) => mongoose.Types.ObjectId.isValid(id);

const syncPaymentState = syncInvoicePaymentState;

interface PaymentInput {
    amount?: unknown;
    paidAt?: unknown;
    paymentMethod?: unknown;
    paymentReference?: unknown;
    note?: unknown;
}

const applyPayment = (invoice: any, input: PaymentInput): string | null => {
    if (invoice.status === 'void') return 'A void invoice cannot take payments';
    if (!invoice.total || invoice.total <= 0) return 'This invoice has no amount to pay';
    if (invoice.status === 'paid' && (invoice.payments || []).length === 0) return 'This invoice is already fully paid';

    const balance = invoiceBalanceDue({ status: 'issued', total: invoice.total, payments: invoice.payments });
    if (balance <= PAYMENT_EPSILON) return 'This invoice is already fully paid';

    const amount = isBlank(input.amount) ? balance : roundMoney(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) return 'Payment amount must be greater than 0';
    if (amount > balance + PAYMENT_EPSILON) return `Payment cannot exceed the balance due (${balance})`;

    if (invoice.status === 'draft') invoice.status = 'issued';
    invoice.payments.push({
        amount,
        paidAt: parseDate(input.paidAt) || new Date(),
        method: typeof input.paymentMethod === 'string' ? input.paymentMethod.trim().slice(0, 60) : '',
        reference: typeof input.paymentReference === 'string' ? input.paymentReference.trim().slice(0, 100) : '',
        note: typeof input.note === 'string' ? input.note.trim().slice(0, 300) : '',
    } as any);
    syncPaymentState(invoice);
    return null;
};

export const listInvoicesForOrganization = async (req: Request, res: Response) => {
    try {
        const orgId = String(req.params.id);
        if (!isValidId(orgId)) return res.status(400).json({ success: false, message: 'Invalid organization id' });

        const invoices = await Invoice.find({ organizationId: orgId }).sort({ issueDate: -1, createdAt: -1 }).lean();
        return res.status(200).json({ success: true, invoices: invoices.map(serializeInvoice) });
    } catch (error) {
        console.error('Error listing invoices:', error);
        return res.status(500).json({ success: false, message: 'Server error listing invoices' });
    }
};

export const createManualInvoice = async (req: Request, res: Response) => {
    try {
        const orgId = String(req.params.id);
        if (!isValidId(orgId)) return res.status(400).json({ success: false, message: 'Invalid organization id' });

        const organization = await Organization.findById(orgId);
        if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

        const body = req.body || {};
        const rawItems = Array.isArray(body.items) ? body.items : [];
        if (rawItems.length === 0) return res.status(400).json({ success: false, message: 'At least one line item is required' });
        for (const item of rawItems) {
            if (isBlank(item.description)) return res.status(400).json({ success: false, message: 'Every line item needs a description' });
        }

        const discountPercent = Number(body.discountPercent ?? 0);
        const taxPercent = Number(body.taxPercent ?? 0);
        if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
            return res.status(400).json({ success: false, message: 'Discount must be between 0 and 100' });
        }
        if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
            return res.status(400).json({ success: false, message: 'Tax must be between 0 and 100' });
        }

        const invoice = await createInvoiceDocument({
            organization,
            items: rawItems,
            discountPercent,
            taxPercent,
            periodStart: parseDate(body.periodStart) || undefined,
            periodEnd: parseDate(body.periodEnd) || undefined,
            notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) : undefined,
        });

        return res.status(201).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        console.error('Error creating manual invoice:', error);
        return res.status(500).json({ success: false, message: 'Server error creating invoice' });
    }
};

export const getInvoice = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id).lean();
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        console.error('Error fetching invoice:', error);
        return res.status(500).json({ success: false, message: 'Server error fetching invoice' });
    }
};

export const updateInvoice = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
        if (invoice.status === 'void') return res.status(400).json({ success: false, message: 'A void invoice cannot be edited' });

        const body = req.body || {};

        if (body.items !== undefined) {
            const rawItems = Array.isArray(body.items) ? body.items : [];
            if (rawItems.length === 0) return res.status(400).json({ success: false, message: 'At least one line item is required' });
            for (const item of rawItems) {
                if (isBlank(item.description)) return res.status(400).json({ success: false, message: 'Every line item needs a description' });
            }
            const discountPercent = body.discountPercent !== undefined ? Number(body.discountPercent) : invoice.discountPercent;
            const taxPercent = body.taxPercent !== undefined ? Number(body.taxPercent) : invoice.taxPercent;
            if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
                return res.status(400).json({ success: false, message: 'Discount must be between 0 and 100' });
            }
            if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
                return res.status(400).json({ success: false, message: 'Tax must be between 0 and 100' });
            }
            const totals = computeInvoiceTotals(rawItems, discountPercent, taxPercent);
            invoice.set({
                items: totals.items,
                subtotal: totals.subtotal,
                discountPercent: totals.discountPercent,
                discountAmount: totals.discountAmount,
                taxPercent: totals.taxPercent,
                taxAmount: totals.taxAmount,
                total: totals.total,
            });
        } else if (body.discountPercent !== undefined || body.taxPercent !== undefined) {
            const discountPercent = body.discountPercent !== undefined ? Number(body.discountPercent) : invoice.discountPercent;
            const taxPercent = body.taxPercent !== undefined ? Number(body.taxPercent) : invoice.taxPercent;
            if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
                return res.status(400).json({ success: false, message: 'Discount must be between 0 and 100' });
            }
            if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
                return res.status(400).json({ success: false, message: 'Tax must be between 0 and 100' });
            }
            const totals = computeInvoiceTotals(invoice.items as any, discountPercent, taxPercent);
            invoice.set({
                discountPercent: totals.discountPercent,
                discountAmount: totals.discountAmount,
                taxPercent: totals.taxPercent,
                taxAmount: totals.taxAmount,
                total: totals.total,
            });
        }

        if (body.dueDate !== undefined) {
            const d = parseDate(body.dueDate);
            if (body.dueDate && !d) return res.status(400).json({ success: false, message: 'Invalid due date' });
            invoice.dueDate = d || undefined;
        }
        if (body.issueDate !== undefined) {
            const d = parseDate(body.issueDate);
            if (!d) return res.status(400).json({ success: false, message: 'Invalid issue date' });
            invoice.issueDate = d;
        }
        if (typeof body.notes === 'string') invoice.notes = body.notes.trim().slice(0, 1000);
        if (typeof body.terms === 'string') invoice.terms = body.terms.trim().slice(0, 2000);

        if (body.billedTo && typeof body.billedTo === 'object') {
            const bt: any = invoice.billedTo || {};
            const allowed = ['name', 'contactName', 'email', 'phone', 'address', 'gstin'] as const;
            for (const k of allowed) {
                if (typeof body.billedTo[k] === 'string') bt[k] = body.billedTo[k].trim().slice(0, 200);
            }
            invoice.billedTo = bt;
        }
        if (body.seller && typeof body.seller === 'object') {
            const s: any = invoice.seller || {};
            const allowed = ['name', 'email', 'phone', 'address', 'gstin', 'paymentInstructions'] as const;
            for (const k of allowed) {
                if (typeof body.seller[k] === 'string') s[k] = body.seller[k].trim().slice(0, 500);
            }
            invoice.seller = s;
        }

        syncPaymentState(invoice);
        await invoice.save();
        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error updating invoice:', error);
        return res.status(500).json({ success: false, message: 'Server error updating invoice' });
    }
};

export const issueInvoice = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
        if (invoice.status !== 'draft') return res.status(400).json({ success: false, message: 'Only a draft invoice can be issued' });
        if (!invoice.items || invoice.items.length === 0) return res.status(400).json({ success: false, message: 'Cannot issue an invoice with no line items' });

        invoice.status = 'issued';
        await invoice.save();
        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error issuing invoice:', error);
        return res.status(500).json({ success: false, message: 'Server error issuing invoice' });
    }
};

export const markInvoicePaid = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

        const problem = applyPayment(invoice, req.body || {});
        if (problem) return res.status(400).json({ success: false, message: problem });

        await invoice.save();
        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error recording invoice payment:', error);
        return res.status(500).json({ success: false, message: 'Server error recording payment' });
    }
};

export const recordBulkPayment = async (req: Request, res: Response) => {
    try {
        const body = req.body || {};
        const ids: string[] = Array.isArray(body.invoiceIds) ? Array.from(new Set(body.invoiceIds.map((x: unknown) => String(x)))) : [];
        if (ids.length === 0) return res.status(400).json({ success: false, message: 'Select at least one invoice' });
        if (ids.length > 200) return res.status(400).json({ success: false, message: 'Too many invoices selected (max 200)' });
        if (ids.some((x) => !isValidId(x))) return res.status(400).json({ success: false, message: 'Invalid invoice id in selection' });

        const shared = {
            paidAt: body.paidAt,
            paymentMethod: body.paymentMethod,
            paymentReference: body.paymentReference,
            note: body.note,
        };

        const result = await mongoose.connection.transaction(async (session) => {
            const invoices = await Invoice.find({ _id: { $in: ids } }, null, { session });
            if (invoices.length !== ids.length) return { status: 404, message: 'One or more selected invoices were not found' };
            if (new Set(invoices.map((i) => String(i.organizationId))).size > 1) {
                return { status: 400, message: 'Selected invoices belong to different institutes' };
            }

            invoices.sort((a, b) => new Date(a.dueDate || a.issueDate).getTime() - new Date(b.dueDate || b.issueDate).getTime());
            for (const invoice of invoices) {
                const problem = applyPayment(invoice, shared);
                if (problem) return { status: 400, message: `${invoice.invoiceNumber}: ${problem}` };
            }
            for (const invoice of invoices) await invoice.save({ session });
            return { status: 200, invoices };
        });

        if (!result.invoices) return res.status(result.status).json({ success: false, message: result.message });
        return res.status(200).json({ success: true, invoices: result.invoices.map(serializeInvoice) });
    } catch (error) {
        console.error('Error recording bulk payment:', error);
        return res.status(500).json({ success: false, message: 'Server error recording payments' });
    }
};

export const deleteInvoicePayment = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const paymentId = String(req.params.paymentId);
        if (!isValidId(id) || !isValidId(paymentId)) return res.status(400).json({ success: false, message: 'Invalid id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
        if (invoice.status === 'void') return res.status(400).json({ success: false, message: 'A void invoice cannot be changed' });

        const before = invoice.payments.length;
        invoice.payments = invoice.payments.filter((p: any) => String(p._id) !== paymentId) as any;
        if (invoice.payments.length === before) return res.status(404).json({ success: false, message: 'Payment not found' });

        syncPaymentState(invoice);
        await invoice.save();
        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error deleting invoice payment:', error);
        return res.status(500).json({ success: false, message: 'Server error deleting payment' });
    }
};

export const markInvoiceUnpaid = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
        if (invoice.status !== 'paid' && invoice.status !== 'issued') {
            return res.status(400).json({ success: false, message: 'Only an issued or paid invoice can be marked unpaid' });
        }

        invoice.payments = [] as any;
        invoice.status = 'issued';
        invoice.paidAt = undefined;
        invoice.paymentMethod = '';
        invoice.paymentReference = '';
        await invoice.save();
        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error marking invoice unpaid:', error);
        return res.status(500).json({ success: false, message: 'Server error marking invoice unpaid' });
    }
};

export const voidInvoice = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id);
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
        if (invoice.status === 'void') return res.status(400).json({ success: false, message: 'Invoice is already void' });

        const body = req.body || {};
        const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
        const discardPayments = body.discardPayments === true || body.discardPayments === 'true';

        const amountPaid = invoiceAmountPaid(invoice);
        const hasPayments = amountPaid > PAYMENT_EPSILON;
        if (hasPayments && !discardPayments) {
            return res.status(409).json({
                success: false,
                code: 'HAS_PAYMENTS',
                message: `${invoice.invoiceNumber} already has ${invoice.currency || 'INR'} ${amountPaid} recorded as paid. Confirm to void it together with those payments.`,
            });
        }

        const contribution = {
            subtotal: invoice.subtotal || 0,
            discountAmount: invoice.discountAmount || 0,
            taxAmount: invoice.taxAmount || 0,
            total: invoice.total || 0,
        };

        const reasonParts = [reason ? `Voided by platform admin: ${reason}` : 'Voided by platform admin'];
        if (hasPayments) reasonParts.push(`${invoice.currency || 'INR'} ${amountPaid} of recorded payments was discarded with it`);

        invoice.status = 'void';
        invoice.voidReason = reasonParts.join('; ');
        if (hasPayments || (invoice.payments || []).length > 0) {
            invoice.payments = [] as any;
            invoice.paidAt = undefined;
            invoice.paymentMethod = '';
            invoice.paymentReference = '';
        }
        await invoice.save();

        if (invoice.installment && invoice.installment.kind && invoice.subscriptionId) {
            try {
                const less = (field: keyof typeof contribution) => ({
                    $max: [0, { $round: [{ $subtract: [{ $ifNull: [`$pricing.${field}`, 0] }, contribution[field]] }, 2] }],
                });
                await Subscription.updateOne({ _id: invoice.subscriptionId }, [{
                    $set: {
                        'pricing.subtotal': less('subtotal'),
                        'pricing.discountAmount': less('discountAmount'),
                        'pricing.taxAmount': less('taxAmount'),
                        'pricing.total': less('total'),
                    },
                }], { updatePipeline: true });
            } catch (subError) {
                console.error('Invoice voided, but the subscription plan amount could not be adjusted:', subError);
            }
        }

        return res.status(200).json({ success: true, invoice: serializeInvoice(invoice) });
    } catch (error) {
        if (changedMeanwhile(error, res)) return;
        console.error('Error voiding invoice:', error);
        return res.status(500).json({ success: false, message: 'Server error voiding invoice' });
    }
};

export const downloadInvoicePdf = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        if (!isValidId(id)) return res.status(400).json({ success: false, message: 'Invalid invoice id' });

        const invoice = await Invoice.findById(id).lean();
        if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

        const pdf = await renderInvoicePdf(serializeInvoice(invoice) as any);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
        return res.status(200).send(pdf);
    } catch (error) {
        console.error('Error generating invoice PDF:', error);
        return res.status(500).json({ success: false, message: 'Server error generating invoice PDF' });
    }
};
