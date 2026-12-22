import { Model } from 'mongoose';
import { SUPPORT_EMAIL } from './support';

export const FAIR_USE = {
    admins: 25,
    streams: 100,
    targetExams: 100,
    subjects: 300,
    feeStructures: 1000,
    tests: 5000,
    notices: 5000,
    materials: 20000,
};

export const fairUseBlock = async (model: Model<any>, organizationId: unknown, max: number, what: string): Promise<string | null> => {
    const count = await model.countDocuments({ organizationId });
    return count >= max
        ? `Your institute already has ${count.toLocaleString('en-IN')} ${what}, the most one institute can keep. Delete old ones you no longer need, or write to ${SUPPORT_EMAIL}.`
        : null;
};
