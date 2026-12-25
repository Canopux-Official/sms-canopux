import mongoose, { Schema, Document } from 'mongoose';

export interface IPlan extends Document {
    name: string;
    description?: string;
    minStudents: number;
    maxStudents?: number;
    durationDays: number;
    price: number;
    monthlyMaintenance: number;
    monthlyPrice: number;
    pricingModel: 'fixed' | 'per_student';
    pricePerStudent: number;
    currency: string;
    maxDiscountPercent: number;
    setupFee: number;
}

const PlanSchema: Schema = new Schema({
    name: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: '',
    },
    minStudents: {
        type: Number,
        required: true,
        default: 0,
    },
    maxStudents: {
        type: Number,
    },
    durationDays: {
        type: Number,
        default: 30,
        min: 1,
    },
    pricingModel: {
        type: String,
        enum: ['fixed', 'per_student'],
        default: 'fixed',
    },
    price: {
        type: Number,
        default: 0,
        min: 0,
    },
    monthlyMaintenance: {
        type: Number,
        min: 0,
    },
    pricePerStudent: {
        type: Number,
        default: 0,
        min: 0,
    },
    monthlyPrice: {
        type: Number,
        required: true,
        default: 0,
    },
    currency: {
        type: String,
        default: 'INR',
    },
    maxDiscountPercent: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
    },
    setupFee: {
        type: Number,
        default: 0,
        min: 0,
    },
}, { timestamps: true });

export default mongoose.model<IPlan>('Plan', PlanSchema);
