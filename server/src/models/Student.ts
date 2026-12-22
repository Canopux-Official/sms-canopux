import mongoose, { Schema, Document } from 'mongoose';

export interface IStudent extends Document {
  organizationId: mongoose.Types.ObjectId;
  enrollmentNumber: string;
  profilePhoto?: string;
  profilePhotoPublicId?: string;
  name: string;
  dob: Date;
  phoneNumber: string;
  parentPhoneNumber?: string;
  email: string;
  currentClass: string;
  password: string;
  stream?: mongoose.Types.ObjectId;
  targetExams: mongoose.Types.ObjectId[];
  enrolledSubjects: mongoose.Types.ObjectId[];
  academicSession: string;
  admissionDate: Date;
  isActive: boolean;
}

const StudentSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  enrollmentNumber: { type: String, required: true, index: true },
  profilePhoto: { type: String, default: '' },
  profilePhotoPublicId: { type: String, default: '' },
  name: { type: String, required: true },
  dob: { type: Date, required: true },
  phoneNumber: { type: String, required: true, index: true },
  parentPhoneNumber: { type: String },
  email: { type: String, index: true },
  password: { type: String, required: true },

  currentClass: {
    type: String,
    required: true,
    enum: ['9', '10', '11', '12', 'dropper-1', 'dropper-2']
  },

  stream: {
    type: Schema.Types.ObjectId,
    ref: 'Stream',
    default: null
  },

  targetExams: [{
    type: Schema.Types.ObjectId,
    ref: 'TargetExam',
    required: true
  }],

  enrolledSubjects: [{
    type: Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  }],

  academicSession: { type: String, required: true },
  admissionDate: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },

}, { timestamps: true });

StudentSchema.index({ organizationId: 1, enrollmentNumber: 1 }, { unique: true });
StudentSchema.index({ organizationId: 1, phoneNumber: 1 }, { unique: true });

StudentSchema.set('toJSON', {
  transform: (_doc, ret: any) => {
    delete ret.password;
    return ret;
  }
});

StudentSchema.index({ organizationId: 1, admissionDate: -1, _id: -1 });
StudentSchema.index({ organizationId: 1, isActive: 1, currentClass: 1, stream: 1, name: 1 });

export default mongoose.model<IStudent>('Student', StudentSchema);
