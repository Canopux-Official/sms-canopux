import Subscription from '../models/Subscription';
import { DAY_MS, addDays, daysRemaining, soonDaysFor } from '../utils/billing';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../utils/support';

export const TRIAL_DAYS = 7;
export const TRIAL_MAX_STUDENTS = 100;
export const GRACE_DAYS = 7;
export const READ_ONLY_DAYS = 21;
export const graceDaysFor = (isTrial?: boolean) => (isTrial ? 0 : GRACE_DAYS);

export type PlanAccessState = 'none' | 'active' | 'expiring_soon' | 'grace' | 'read_only' | 'blocked';

export interface PlanAccess {
    state: PlanAccessState;
    isTrial: boolean;
    planName: string | null;
    maxStudents: number | null;
    endDate: Date | null;
    readOnlyFrom: Date | null;
    blockedFrom: Date | null;
    daysLeft: number;
}

const NO_PLAN: PlanAccess = {
    state: 'none',
    isTrial: false,
    planName: null,
    maxStudents: null,
    endDate: null,
    readOnlyFrom: null,
    blockedFrom: null,
    daysLeft: 0,
};

export const planAccessFromSubscription = (sub: any, now: Date = new Date()): PlanAccess => {
    if (!sub) return NO_PLAN;
    const endDate = new Date(sub.endDate);
    const readOnlyFrom = addDays(endDate, graceDaysFor(sub.isTrial));
    const blockedFrom = addDays(readOnlyFrom, READ_ONLY_DAYS);
    const t = now.getTime();

    let state: PlanAccessState;
    let until: Date;
    if (t >= blockedFrom.getTime()) {
        state = 'blocked';
        until = blockedFrom;
    } else if (t >= readOnlyFrom.getTime()) {
        state = 'read_only';
        until = blockedFrom;
    } else if (t >= endDate.getTime()) {
        state = 'grace';
        until = readOnlyFrom;
    } else {
        state = daysRemaining(endDate, now) <= soonDaysFor(sub.isTrial) ? 'expiring_soon' : 'active';
        until = endDate;
    }

    const max = sub.planSnapshot?.maxStudents;
    return {
        state,
        isTrial: Boolean(sub.isTrial),
        planName: sub.planSnapshot?.name || null,
        maxStudents: typeof max === 'number' ? max : null,
        endDate,
        readOnlyFrom,
        blockedFrom,
        daysLeft: state === 'blocked' ? 0 : daysRemaining(until, now),
    };
};

export const findCurrentSubscription = (organizationId: unknown) =>
    Subscription.findOne({ organizationId, status: 'active' })
        .sort({ startDate: -1, createdAt: -1 })
        .select('planSnapshot startDate endDate isTrial remindersSent organizationId')
        .lean();

const CACHE_MS = 60 * 1000;
const cache = new Map<string, { at: number; sub: any }>();

export const getPlanAccess = async (organizationId: unknown, now: Date = new Date()): Promise<PlanAccess> => {
    const key = String(organizationId);
    const hit = cache.get(key);
    if (hit && now.getTime() - hit.at < CACHE_MS) return planAccessFromSubscription(hit.sub, now);

    const sub = await findCurrentSubscription(organizationId);
    if (cache.size > 5000) cache.clear();
    cache.set(key, { at: now.getTime(), sub });
    return planAccessFromSubscription(sub, now);
};

export const forgetPlanAccess = (organizationId: unknown) => {
    cache.delete(String(organizationId));
};

export const formatPlanDate = (date: Date) =>
    date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

const contactLine = `write to ${SUPPORT_EMAIL} or call ${SUPPORT_PHONE}`;

export const readOnlyMessage = (access: PlanAccess) => access.isTrial
    ? `Your free trial ended on ${formatPlanDate(access.endDate!)}, so your account can only be viewed until you pick a plan. Nothing has been deleted. To pick a plan, ${contactLine}. If no plan is picked, the account will be closed for everyone on ${formatPlanDate(access.blockedFrom!)}.`
    : `Your Vidyorbit plan ended on ${formatPlanDate(access.endDate!)}, so your account can only be viewed right now. Nothing has been deleted. To renew, ${contactLine}. If it isn't renewed, the account will be closed for everyone on ${formatPlanDate(access.blockedFrom!)}.`;

export const blockedMessage = (role: string) =>
    role === 'student'
        ? "Your institute's Vidyorbit account is closed for now. Please contact your institute."
        : `Your Vidyorbit plan has not been renewed, so the account is closed for now. Your data is safe. To renew and open it again, ${contactLine}.`;

export const PLAN_READ_ONLY = 'PLAN_READ_ONLY';
export const PLAN_BLOCKED = 'PLAN_BLOCKED';

export const isWriteMethod = (method: string) => !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());

export const trialEndDate = (start: Date) => new Date(start.getTime() + TRIAL_DAYS * DAY_MS);
