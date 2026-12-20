import mongoose, { Schema, Document } from 'mongoose';

export const DEMO_STATUSES = ['new', 'contacted', 'closed'] as const;

export interface IDemoRequest extends Document {
  name: string;
  institute: string;
  phone: string;
  city: string;
  status: (typeof DEMO_STATUSES)[number];
  createdAt: Date;
}

const DemoRequestSchema: Schema = new Schema({
  name: { type: String, required: true },
  institute: { type: String, required: true },
  phone: { type: String, required: true },
  city: { type: String, required: true },
  status: { type: String, enum: DEMO_STATUSES, default: 'new' },
}, { timestamps: true });

DemoRequestSchema.index({ createdAt: -1 });
DemoRequestSchema.index({ phone: 1, createdAt: -1 });
DemoRequestSchema.index({ status: 1 });

export default mongoose.model<IDemoRequest>('DemoRequest', DemoRequestSchema);
