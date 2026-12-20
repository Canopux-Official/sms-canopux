import mongoose, { Schema, Document } from 'mongoose';

export interface IInstallmentTemplate {
  label: string;      
  dueDate: Date;
  amount: number;
}

export interface IFeeStructure extends Document {
  organizationId: mongoose.Types.ObjectId;
  classType: '9' | '10' | '11' | '12' | 'dropper-1' | 'dropper-2';
  stream?: mongoose.Types.ObjectId | null;   
  targetExam: mongoose.Types.ObjectId;
  academicSession: string;
  totalAmount: number;                     
  installments: IInstallmentTemplate[];
  isActive: boolean;
}

const InstallmentTemplateSchema = new Schema<IInstallmentTemplate>({
  label: { type: String, required: true },
  dueDate: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0 }
}, { _id: false });

const FeeStructureSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  classType: {
    type: String,
    required: true,
    enum: ['9', '10', '11', '12', 'dropper-1', 'dropper-2']
  },
  stream: {
    type: Schema.Types.ObjectId,
    ref: 'Stream',
    default: null
  },
  targetExam: {
    type: Schema.Types.ObjectId,
    ref: 'TargetExam',
    required: true
  },
  academicSession: {
    type: String,
    required: true
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  installments: {
    type: [InstallmentTemplateSchema],
    validate: {
      validator: (arr: IInstallmentTemplate[]) => Array.isArray(arr) && arr.length > 0,
      message: 'At least one installment is required'
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

FeeStructureSchema.index(
  { organizationId: 1, classType: 1, stream: 1, targetExam: 1, academicSession: 1 },
  { unique: true }
);

export default mongoose.model<IFeeStructure>('FeeStructure', FeeStructureSchema);
