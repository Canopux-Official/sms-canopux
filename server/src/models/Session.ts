import mongoose, { Schema, Document } from 'mongoose';

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  userType: 'Student' | 'Admin' | 'PlatformAdmin';
  organizationId?: mongoose.Types.ObjectId;
  refreshToken: string;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    userType: { type: String, enum: ['Student', 'Admin', 'PlatformAdmin'], required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', index: true },
    refreshToken: { type: String, required: true },
    userAgent: { type: String },
    ipAddress: { type: String },
    expiresAt: { type: Date, required: true, index: { expires: '0' } }
  },
  { timestamps: true }
);

SessionSchema.index({ refreshToken: 1 });

export default mongoose.model<ISession>('Session', SessionSchema);
