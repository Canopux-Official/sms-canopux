import mongoose, { Schema, Document } from 'mongoose';

export interface IInstallment {
  _id?: mongoose.Types.ObjectId;
  label: string;
  dueDate: Date;
  amount: number;
  paidAmount: number;
  status: 'pending' | 'partial' | 'paid';
}

export interface IStudentFee extends Document {
  organizationId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  feeStructureId?: mongoose.Types.ObjectId | null;
  academicSession: string;

  originalAmount: number;
  discountAmount: number;
  discountReason?: string;
  netPayable: number;

  installments: IInstallment[];

  totalPaid: number;
  totalDue: number;
  isFullyPaid: boolean;
}

const InstallmentSchema = new Schema<IInstallment>({
  label: { type: String, required: true },
  dueDate: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'partial', 'paid'],
    default: 'pending'
  }
});

const StudentFeeSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  studentId: {
    type: Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  feeStructureId: {
    type: Schema.Types.ObjectId,
    ref: 'FeeStructure',
    default: null
  },
  academicSession: { type: String, required: true },

  originalAmount: { type: Number, required: true, min: 0 },
  discountAmount: { type: Number, default: 0, min: 0 },
  discountReason: { type: String, default: '' },
  netPayable: { type: Number, required: true, min: 0 },

  installments: {
    type: [InstallmentSchema],
    validate: {
      validator: (arr: IInstallment[]) => Array.isArray(arr) && arr.length > 0,
      message: 'At least one installment is required'
    }
  },

  totalPaid: { type: Number, default: 0, min: 0 },
  totalDue: { type: Number, required: true, min: 0 },
  isFullyPaid: { type: Boolean, default: false }
}, { timestamps: true, optimisticConcurrency: true });

StudentFeeSchema.index({ studentId: 1, academicSession: 1 }, { unique: true });

StudentFeeSchema.index({ organizationId: 1, academicSession: 1, totalDue: -1 });

export default mongoose.model<IStudentFee>('StudentFee', StudentFeeSchema);
