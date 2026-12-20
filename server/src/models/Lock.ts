import mongoose, { Schema } from 'mongoose';

interface ILock {
  _id: string;
  owner: string;
  expiresAt: Date;
}

const LockSchema = new Schema<ILock>({
  _id: { type: String, required: true },
  owner: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export default mongoose.model<ILock>('Lock', LockSchema);
