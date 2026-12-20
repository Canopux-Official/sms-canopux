import mongoose, { Schema, Document } from 'mongoose';

export interface ISubject extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  stream?: mongoose.Types.ObjectId;
  isActive: boolean;
}

const SubjectSchema: Schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: {
    type: String,
    required: true,
  },

  stream: {
    type: Schema.Types.ObjectId,
    ref: 'Stream',
    required: false
  },

  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

SubjectSchema.index({ organizationId: 1, name: 1 }, { unique: true });

export default mongoose.model<ISubject>('Subject', SubjectSchema);
