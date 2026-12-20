import mongoose, { Schema, Document } from 'mongoose';

export interface IAdmin extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  phoneNumber: string;
  role: 'superadmin' | 'admin';
  email: string;
  password: string;
  permissions?: {
    students: boolean;
    streams: boolean;
    targetExams: boolean;
    subjects: boolean;
    session: boolean;
    upload: boolean;
    notice: boolean;
    attendance: boolean;
    marks: boolean;
    landingPage: boolean;
    fees: boolean;
  };
}

const AdminSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: {
    type: String,
    required: true,
  },

  phoneNumber: {
    type: String,
    required: true,
  },

  role: {
    type: String,
    enum: ['superadmin', 'admin'],
    default: 'admin',
  },
  email: {
    type: String,
    required: true
  },
  password: {
    type: String,
    required: true,
  },
  permissions: {
    students: { type: Boolean, default: false },
    streams: { type: Boolean, default: false },
    targetExams: { type: Boolean, default: false },
    subjects: { type: Boolean, default: false },
    session: { type: Boolean, default: false },
    upload: { type: Boolean, default: false },
    notice: { type: Boolean, default: false },
    attendance: { type: Boolean, default: false },
    marks: { type: Boolean, default: false },
    landingPage: { type: Boolean, default: false },
    fees: { type: Boolean, default: false }
  }
}, { timestamps: true });

AdminSchema.index({ organizationId: 1, phoneNumber: 1 }, { unique: true });
AdminSchema.index({ organizationId: 1, email: 1 }, { unique: true });

AdminSchema.set('toJSON', {
  transform: (_doc, ret: any) => {
    delete ret.password;
    return ret;
  }
});

export default mongoose.model<IAdmin>('Admin', AdminSchema);
