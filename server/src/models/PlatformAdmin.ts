import mongoose, { Schema, Document } from 'mongoose';

export interface IPlatformAdmin extends Document {
  name: string;
  email: string;
  password: string;
  role: 'platform-superadmin';
}

const PlatformAdminSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['platform-superadmin'],
      default: 'platform-superadmin',
    },
  },
  { timestamps: true }
);

export default mongoose.model<IPlatformAdmin>('PlatformAdmin', PlatformAdminSchema);
