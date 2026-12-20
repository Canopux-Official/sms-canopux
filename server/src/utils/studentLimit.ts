import Student from '../models/Student';
import Subscription from '../models/Subscription';

export const STUDENT_LIMIT_MESSAGE =
    'Student limit reached for your current plan. Deactivate students who have left, or contact Canopux at hello@canopux.org to upgrade.';

/**
 * How many more active students this institute may have. Infinity when there is no plan or the
 * plan is unlimited. Deactivated students do not use up a place.
 */
export const getFreeStudentPlaces = async (organizationId: string): Promise<number> => {
    const subscription = await Subscription.findOne({ organizationId, status: 'active' })
        .sort({ startDate: -1 })
        .select('planSnapshot.maxStudents');
    const max = subscription?.planSnapshot?.maxStudents;
    if (max === null || max === undefined) return Infinity;

    return Math.max(0, max - await Student.countDocuments({ organizationId, isActive: true }));
};
