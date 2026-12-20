import mongoose, { Schema, Document } from 'mongoose';

export interface IFeePayment extends Document {
  organizationId: mongoose.Types.ObjectId;
  studentFeeId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  installmentId: mongoose.Types.ObjectId;
  installmentLabel: string;

  amount: number;
  mode: 'cash' | 'upi' | 'card' | 'bank_transfer' | 'cheque';
  transactionRef?: string;

  receiptNumber: string;
  collectedBy: mongoose.Types.ObjectId;
  remarks?: string;

  status: 'success' | 'refunded';
  paidAt: Date;
}

const FeePaymentSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  studentFeeId: {
    type: Schema.Types.ObjectId,
    ref: 'StudentFee',
    required: true
  },
  studentId: {
    type: Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  installmentId: {
    type: Schema.Types.ObjectId,
    required: true
  },
  installmentLabel: { type: String, required: true },

  amount: { type: Number, required: true, min: 0.01 },
  mode: {
    type: String,
    enum: ['cash', 'upi', 'card', 'bank_transfer', 'cheque'],
    required: true
  },
  transactionRef: { type: String, default: '' },

  receiptNumber: { type: String, required: true },
  collectedBy: {
    type: Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  remarks: { type: String, default: '' },

  status: {
    type: String,
    enum: ['success', 'refunded'],
    default: 'success'
  },
  paidAt: { type: Date, default: Date.now }
}, { timestamps: true });

FeePaymentSchema.index({ studentId: 1, paidAt: -1 });
FeePaymentSchema.index({ organizationId: 1, receiptNumber: 1 }, { unique: true });

FeePaymentSchema.index({ organizationId: 1, paidAt: -1 });

export default mongoose.model<IFeePayment>('FeePayment', FeePaymentSchema);
