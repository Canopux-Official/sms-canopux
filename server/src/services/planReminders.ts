import Subscription from '../models/Subscription';
import Organization from '../models/Organization';
import Admin from '../models/Admin';
import { mailFrom, sendMail } from '../config/mailer';
import { emailBrandFooter, escapeHtml, loginUrl } from '../utils/emailBrand';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../utils/support';
import { EXPIRING_SOON_DAYS, addDays } from '../utils/billing';
import { READ_ONLY_DAYS, graceDaysFor, PlanAccess, PlanAccessState, formatPlanDate, planAccessFromSubscription } from './planAccess';

type Stage = 'ending_soon' | 'ended' | 'read_only' | 'blocked';

const STAGES: Stage[] = ['ending_soon', 'ended', 'read_only', 'blocked'];

const STAGE_FOR: Partial<Record<PlanAccessState, Stage>> = {
    expiring_soon: 'ending_soon',
    grace: 'ended',
    read_only: 'read_only',
    blocked: 'blocked',
};

const TIME_BUDGET_MS = 7000;
const MAX_PER_RUN = 40;

const what = (access: PlanAccess) => (access.isTrial ? 'free trial' : 'Vidyorbit plan');

const content = (stage: Stage, access: PlanAccess, orgName: string) => {
    const end = formatPlanDate(access.endDate!);
    const readOnly = formatPlanDate(access.readOnlyFrom!);
    const closed = formatPlanDate(access.blockedFrom!);
    switch (stage) {
        case 'ending_soon':
            return {
                subject: `${orgName}: your ${what(access)} ends on ${end}`,
                lines: [
                    `Your ${what(access)} ends on <strong>${end}</strong>.`,
                    access.isTrial
                        ? 'After that, admins can only view data until you pick a plan. To keep everything running without a break, pick a plan before then.'
                        : 'Renew before then to keep everything running without a break.',
                ],
            };
        case 'ended':
            return {
                subject: `${orgName}: your ${what(access)} has ended`,
                lines: [
                    `Your ${what(access)} ended on <strong>${end}</strong>. Everything still works for ${access.daysLeft} more day${access.daysLeft === 1 ? "" : "s"}.`,
                    `From <strong>${readOnly}</strong> your admins will only be able to view data, not change it, until you renew.`,
                ],
            };
        case 'read_only':
            return {
                subject: `${orgName}: your Vidyorbit account is now view only`,
                lines: [
                    access.isTrial
                        ? `Your free trial ended on <strong>${end}</strong>, so admins can now only view data until you pick a plan. Students can still log in. Nothing has been deleted.`
                        : 'Your plan was not renewed, so admins can now only view data. Students can still log in. Nothing has been deleted.',
                    `If ${access.isTrial ? 'no plan is picked' : 'it is not renewed'} by <strong>${closed}</strong>, the account will be closed for everyone, students included.`,
                ],
            };
        case 'blocked':
            return {
                subject: `${orgName}: your Vidyorbit account is closed`,
                lines: [
                    access.isTrial
                        ? `No plan was picked in the ${READ_ONLY_DAYS} days after your free trial ended, so the account is now closed for admins and students.`
                        : `Your plan was not renewed in the ${graceDaysFor(false) + READ_ONLY_DAYS} days after it ended, so the account is now closed for admins and students.`,
                    `Your data is safe. ${access.isTrial ? 'Pick a plan' : 'Renew'} and everything opens again straight away.`,
                ],
            };
    }
};

const buildHtml = (stage: Stage, access: PlanAccess, orgName: string, slug: string) => {
    const { lines } = content(stage, access, orgName);
    const urgent = stage === 'read_only' || stage === 'blocked';
    return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: ${urgent ? '#B71C1C' : '#2E7D32'}; padding: 18px 24px;">
        <p style="color: #ffffff; margin: 0; font-size: 16px; font-weight: 600;">${orgName}</p>
      </div>
      <div style="padding: 24px; color: #333333; font-size: 14px; line-height: 1.6;">
        ${lines.map((l) => `<p style="margin: 0 0 12px;">${l}</p>`).join('')}
        <p style="margin: 16px 0 0;">To ${access.isTrial && stage === 'ending_soon' ? 'pick a plan' : 'renew'}, reply to this email, write to <a href="mailto:${SUPPORT_EMAIL}" style="color: #2E7D32;">${SUPPORT_EMAIL}</a> or call ${SUPPORT_PHONE}.</p>
        ${stage === 'blocked' ? '' : `<p style="margin: 12px 0 0; font-size: 13px; color: #666666;">You can see your plan any time under Billing &amp; Plan at <a href="${loginUrl(slug)}" style="color: #2E7D32;">${loginUrl(slug).replace('https://', '')}</a>.</p>`}
      </div>
${emailBrandFooter}
    </div>`;
};

const recipientFor = async (org: any): Promise<string | null> => {
    const direct = org.billingContact?.email || org.primaryContact?.email;
    if (direct) return String(direct);
    const admin: any = await Admin.findOne({ organizationId: org._id, role: 'superadmin', email: { $nin: [null, ''] } }).select('email').lean();
    return admin?.email || null;
};

export const sendPlanReminders = async (now: Date = new Date()) => {
    const started = Date.now();
    const subs: any[] = await Subscription.find({
        status: 'active',
        endDate: { $lte: addDays(now, EXPIRING_SOON_DAYS) },
        remindersSent: { $ne: 'blocked' },
    })
        .sort({ endDate: 1 })
        .select('organizationId planSnapshot startDate endDate isTrial remindersSent')
        .lean();

    const result = { checked: subs.length, sent: 0, skipped: 0, failed: 0 };

    for (const sub of subs) {
        if (result.sent >= MAX_PER_RUN || Date.now() - started > TIME_BUDGET_MS) break;

        const newer = await Subscription.exists({ organizationId: sub.organizationId, status: 'active', startDate: { $gt: sub.startDate } });
        if (newer) continue;

        const access = planAccessFromSubscription(sub, now);
        const stage = STAGE_FOR[access.state];
        const sent: string[] = sub.remindersSent || [];
        if (!stage || sent.includes(stage)) continue;

        const markAs = STAGES.slice(0, STAGES.indexOf(stage) + 1);
        const claimed = await Subscription.updateOne(
            { _id: sub._id, remindersSent: { $ne: stage } },
            { $addToSet: { remindersSent: { $each: markAs } } }
        );
        if (!claimed.modifiedCount) continue;

        const org: any = await Organization.findById(sub.organizationId).select('name slug status primaryContact billingContact').lean();
        const to = org && org.status === 'active' ? await recipientFor(org) : null;
        if (!to) {
            result.skipped += 1;
            continue;
        }

        const orgName = escapeHtml(String(org.name));
        try {
            await sendMail({
                from: mailFrom('Vidyorbit by Canopux'),
                to,
                replyTo: SUPPORT_EMAIL,
                subject: content(stage, access, String(org.name)).subject,
                html: buildHtml(stage, access, orgName, org.slug),
            });
            result.sent += 1;
        } catch (error) {
            console.error(`Plan reminder failed for ${org.slug}:`, error);
            await Subscription.updateOne({ _id: sub._id }, { $pull: { remindersSent: stage } });
            result.failed += 1;
        }
    }

    return result;
};
