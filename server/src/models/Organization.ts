import mongoose, { Schema, Document } from 'mongoose';

export interface IOrganization extends Document {
    name: string;
    legalName?: string;
    slug: string;
    username?: string;
    status: 'active' | 'suspended' | 'cancelled';
    websiteEnabled?: boolean;

    branding: {
        logoUrl?: string;
        logoPublicId?: string;
        faviconUrl?: string;
        faviconPublicId?: string;
        primaryColor?: string;
        secondaryColor?: string;
        fontFamily?: string;
    };

    subdomain: string;
    customDomain?: string;
    customDomainStatus: 'none' | 'pending' | 'verified' | 'failed';

    planId?: mongoose.Types.ObjectId;
    subscriptionStatus: 'active' | 'past_due' | 'suspended' | 'cancelled';
    currentPeriodStart?: Date;
    currentPeriodEnd?: Date;
    paymentProvider?: {
        name?: string;
        customerId?: string;
        subscriptionId?: string;
    };

    usage: {
        currentStudentCount: number;
        lastCalculatedAt?: Date;
    };

    primaryContact: {
        name: string;
        email: string;
        phone: string;
    };
    billingContact?: {
        name?: string;
        email?: string;
        phone?: string;
    };
    address?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        pincode?: string;
        country?: string;
    };

    metadata?: Record<string, any>;
}

const OrganizationSchema: Schema = new Schema({
    name: {
        type: String,
        required: true,
    },
    legalName: {
        type: String,
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    username: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
    },
    status: {
        type: String,
        enum: ['active', 'suspended', 'cancelled'],
        default: 'active',
    },
    websiteEnabled: {
        type: Boolean,
    },

    branding: {
        logoUrl: { type: String },
        logoPublicId: { type: String },
        faviconUrl: { type: String },
        faviconPublicId: { type: String },
        primaryColor: { type: String },
        secondaryColor: { type: String },
        fontFamily: { type: String },
    },

    subdomain: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    customDomain: {
        type: String,
        unique: true,
        sparse: true,
    },
    customDomainStatus: {
        type: String,
        enum: ['none', 'pending', 'verified', 'failed'],
        default: 'none',
    },

    planId: {
        type: Schema.Types.ObjectId,
        ref: 'Plan',
        required: false,
    },
    subscriptionStatus: {
        type: String,
        enum: ['active', 'past_due', 'suspended', 'cancelled'],
        default: 'active',
    },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    paymentProvider: {
        name: { type: String },
        customerId: { type: String },
        subscriptionId: { type: String },
    },

    usage: {
        currentStudentCount: { type: Number, default: 0 },
        lastCalculatedAt: { type: Date },
    },

    primaryContact: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
    },
    billingContact: {
        name: { type: String },
        email: { type: String },
        phone: { type: String },
    },
    address: {
        line1: { type: String },
        line2: { type: String },
        city: { type: String },
        state: { type: String },
        pincode: { type: String },
        country: { type: String, default: 'India' },
    },

    metadata: {
        type: Schema.Types.Mixed,
    },
}, { timestamps: true });

export default mongoose.model<IOrganization>('Organization', OrganizationSchema);
