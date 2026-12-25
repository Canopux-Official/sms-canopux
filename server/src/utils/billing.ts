export const DAY_MS = 24 * 60 * 60 * 1000;
export const EXPIRING_SOON_DAYS = 7;
export const TRIAL_SOON_DAYS = 2;
export const soonDaysFor = (isTrial?: boolean) => (isTrial ? TRIAL_SOON_DAYS : EXPIRING_SOON_DAYS);

export const toNumber = (value: unknown, fallback = 0): number => {
    if (value === null || value === undefined || value === '') return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
};

export const roundMoney = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

export const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS);

export const daysRemaining = (end: Date, now: Date = new Date()): number =>
    Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));

export interface PlanLike {
    name?: string;
    description?: string;
    minStudents?: number;
    maxStudents?: number | null;
    durationDays?: number;
    price?: number;
    monthlyMaintenance?: number;
    monthlyPrice?: number;
    currency?: string;
    pricingModel?: string;
    pricePerStudent?: number;
    maxDiscountPercent?: number | null;
    setupFee?: number | null;
}

export interface NormalizedPlan {
    name: string;
    description: string;
    minStudents: number;
    maxStudents: number | null;
    durationDays: number;
    oneTimePrice: number;
    monthlyMaintenance: number;
    currency: string;
    maxDiscountPercent: number;
    setupFee: number;
}

export const normalizePlan = (plan: PlanLike): NormalizedPlan => {
    const durationDays = Math.max(1, Math.round(toNumber(plan.durationDays, 30)));
    const maxStudents = plan.maxStudents === null || plan.maxStudents === undefined ? null : toNumber(plan.maxStudents, 0);

    let oneTimePrice: number;
    let monthlyMaintenance: number;
    if (plan.monthlyMaintenance !== undefined && plan.monthlyMaintenance !== null) {
        oneTimePrice = Math.max(0, toNumber(plan.price, 0));
        monthlyMaintenance = Math.max(0, toNumber(plan.monthlyMaintenance, 0));
    } else if (plan.pricingModel === 'per_student') {
        oneTimePrice = 0;
        monthlyMaintenance = Math.max(0, toNumber(plan.pricePerStudent, 0)) * (maxStudents ?? 0);
    } else if (plan.price !== undefined && plan.price !== null && toNumber(plan.price, 0) > 0) {
        oneTimePrice = Math.max(0, toNumber(plan.price, 0));
        monthlyMaintenance = 0;
    } else {
        oneTimePrice = 0;
        monthlyMaintenance = Math.max(0, toNumber(plan.monthlyPrice, 0));
    }

    return {
        name: plan.name ?? '',
        description: plan.description ?? '',
        minStudents: Math.max(0, toNumber(plan.minStudents, 0)),
        maxStudents,
        durationDays,
        oneTimePrice: roundMoney(oneTimePrice),
        monthlyMaintenance: roundMoney(monthlyMaintenance),
        currency: plan.currency || 'INR',
        maxDiscountPercent: clamp(toNumber(plan.maxDiscountPercent, 0), 0, 100),
        setupFee: Math.max(0, roundMoney(toNumber(plan.setupFee, 0))),
    };
};

export const maintenanceMonthsFor = (durationDays: number): number =>
    Math.max(1, Math.round(durationDays / 30));

export interface PriceOverrides {
    maxStudents?: number | null;
    durationDays?: number;
    oneTimePrice?: number;
    monthlyMaintenance?: number;
}

export interface PlanPriceBreakdown {
    oneTimePrice: number;
    monthlyMaintenance: number;
    maintenanceMonths: number;
    maintenanceTotal: number;
    subtotal: number;
    durationDays: number;
    maxStudents: number | null;
}

export const calculatePlanPrice = (
    planInput: PlanLike,
    overrides: PriceOverrides = {}
): PlanPriceBreakdown => {
    const plan = normalizePlan(planInput);
    const durationDays =
        overrides.durationDays !== undefined ? Math.max(1, Math.round(toNumber(overrides.durationDays, plan.durationDays))) : plan.durationDays;
    const maxStudents = overrides.maxStudents !== undefined ? overrides.maxStudents : plan.maxStudents;

    const oneTimePrice = roundMoney(
        overrides.oneTimePrice !== undefined && overrides.oneTimePrice !== null
            ? Math.max(0, toNumber(overrides.oneTimePrice, 0))
            : plan.oneTimePrice
    );
    const monthlyMaintenance = roundMoney(
        overrides.monthlyMaintenance !== undefined && overrides.monthlyMaintenance !== null
            ? Math.max(0, toNumber(overrides.monthlyMaintenance, 0))
            : plan.monthlyMaintenance
    );
    const maintenanceMonths = maintenanceMonthsFor(durationDays);
    const maintenanceTotal = roundMoney(monthlyMaintenance * maintenanceMonths);

    return {
        oneTimePrice,
        monthlyMaintenance,
        maintenanceMonths,
        maintenanceTotal,
        subtotal: roundMoney(oneTimePrice + maintenanceTotal),
        durationDays,
        maxStudents,
    };
};

export interface PricingBreakdown {
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    taxPercent: number;
    taxAmount: number;
    total: number;
}

export const computePricing = (subtotalInput: number, discountPercentInput = 0, taxPercentInput = 0): PricingBreakdown => {
    const subtotal = roundMoney(toNumber(subtotalInput, 0));
    const discountPercent = clamp(toNumber(discountPercentInput, 0), 0, 100);
    const taxPercent = clamp(toNumber(taxPercentInput, 0), 0, 100);
    const discountAmount = roundMoney((subtotal * discountPercent) / 100);
    const total = roundMoney(subtotal - discountAmount);
    const taxAmount = roundMoney(total - total / (1 + taxPercent / 100));
    return { subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total };
};

export interface RawInvoiceItem {
    description?: unknown;
    quantity?: unknown;
    unitPrice?: unknown;
}

export interface InvoiceItemOut {
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
}

export const computeInvoiceTotals = (
    rawItems: RawInvoiceItem[],
    discountPercent = 0,
    taxPercent = 0
): PricingBreakdown & { items: InvoiceItemOut[] } => {
    const items: InvoiceItemOut[] = rawItems.map((item) => {
        const quantity = toNumber(item.quantity, 1);
        const unitPrice = toNumber(item.unitPrice, 0);
        return {
            description: String(item.description ?? '').trim(),
            quantity,
            unitPrice: roundMoney(unitPrice),
            amount: roundMoney(quantity * unitPrice),
        };
    });
    const subtotal = roundMoney(items.reduce((sum, i) => sum + i.amount, 0));
    return { items, ...computePricing(subtotal, discountPercent, taxPercent) };
};

export type SubscriptionState = 'active' | 'expiring_soon' | 'expired' | 'replaced' | 'cancelled';

export interface SubscriptionTimeline {
    state: SubscriptionState;
    totalDays: number;
    elapsedDays: number;
    daysRemaining: number;
    progressPercent: number;
}

export const getSubscriptionTimeline = (
    sub: { status: string; startDate: Date; endDate: Date; isTrial?: boolean },
    now: Date = new Date()
): SubscriptionTimeline => {
    const start = new Date(sub.startDate);
    const end = new Date(sub.endDate);
    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS));
    const elapsedDays = clamp(Math.floor((now.getTime() - start.getTime()) / DAY_MS), 0, totalDays);
    const remaining = daysRemaining(end, now);
    const expired = end.getTime() <= now.getTime();

    let state: SubscriptionState;
    if (sub.status === 'replaced') state = 'replaced';
    else if (sub.status === 'cancelled') state = 'cancelled';
    else if (expired) state = 'expired';
    else if (remaining <= soonDaysFor(sub.isTrial)) state = 'expiring_soon';
    else state = 'active';

    const progressPercent = expired ? 100 : clamp(Math.round((elapsedDays / totalDays) * 100), 0, 100);

    return { state, totalDays, elapsedDays, daysRemaining: remaining, progressPercent };
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface MonthlySummaryRow {
    month: string;
    label: string;
    isCurrent: boolean;
    plans: string[];
    invoiced: number;
    paid: number;
}

export const buildMonthlySummary = (
    subscriptions: { planName: string; startDate: Date; endDate: Date }[],
    invoices: { issueDate: Date; total: number; status: string }[],
    monthsBack = 12,
    now: Date = new Date()
): MonthlySummaryRow[] => {
    const rows: MonthlySummaryRow[] = [];
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();

    for (let i = 0; i < monthsBack; i++) {
        const monthStart = Date.UTC(y, m - i, 1);
        const monthEnd = Date.UTC(y, m - i + 1, 1);
        const d = new Date(monthStart);

        const plans: string[] = [];
        for (const sub of subscriptions) {
            const overlaps = new Date(sub.startDate).getTime() < monthEnd && new Date(sub.endDate).getTime() > monthStart;
            if (overlaps && !plans.includes(sub.planName)) plans.push(sub.planName);
        }

        let invoiced = 0;
        let paid = 0;
        for (const inv of invoices) {
            const t = new Date(inv.issueDate).getTime();
            if (t >= monthStart && t < monthEnd && (inv.status === 'issued' || inv.status === 'paid')) {
                invoiced += inv.total;
                if (inv.status === 'paid') paid += inv.total;
            }
        }

        rows.push({
            month: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
            label: `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
            isCurrent: i === 0,
            plans,
            invoiced: roundMoney(invoiced),
            paid: roundMoney(paid),
        });
    }
    return rows;
};

export const formatDateDMY = (value: Date | string | undefined | null): string => {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '-';
    return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const formatMoney = (amount: number, currency = 'INR'): string =>
    `${currency} ${toNumber(amount, 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface PaymentLike { amount?: number }
export interface InvoiceMoneyLike {
    status?: string;
    total?: number;
    payments?: PaymentLike[];
    dueDate?: Date | string | null;
}

export const invoiceAmountPaid = (inv: InvoiceMoneyLike): number => {
    if (inv.status === 'void' || inv.status === 'draft') return 0;
    const payments = inv.payments || [];
    if (payments.length === 0) return inv.status === 'paid' ? roundMoney(toNumber(inv.total, 0)) : 0;
    const sum = roundMoney(payments.reduce((acc, p) => acc + toNumber(p.amount, 0), 0));
    return sum;
};

export const invoiceBalanceDue = (inv: InvoiceMoneyLike): number => {
    if (inv.status !== 'issued' && inv.status !== 'paid') return 0;
    return Math.max(0, roundMoney(toNumber(inv.total, 0) - invoiceAmountPaid(inv)));
};

export const PAYMENT_EPSILON = 0.005;

export const syncInvoicePaymentState = (invoice: any): void => {
    if (invoice.status !== 'issued' && invoice.status !== 'paid') return;
    if ((invoice.payments || []).length === 0 && invoice.status === 'paid') return;

    const paid = invoiceAmountPaid(invoice);
    invoice.status = paid + PAYMENT_EPSILON >= (invoice.total || 0) && (invoice.total || 0) > 0 ? 'paid' : 'issued';

    const payments = [...(invoice.payments || [])].sort((a: any, b: any) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime());
    const last = payments[payments.length - 1];
    invoice.paidAt = last ? last.paidAt : undefined;
    invoice.paymentMethod = last?.method || '';
    invoice.paymentReference = last?.reference || '';
};

export const addMonthsUTC = (date: Date, months: number): Date => {
    const day = date.getUTCDate();
    const target = new Date(Date.UTC(
        date.getUTCFullYear(), date.getUTCMonth() + months, 1,
        date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds()
    ));
    const daysInMonth = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(day, daysInMonth));
    return target;
};

export interface ScheduleLine {
    kind: 'one_time' | 'maintenance';
    sequence: number;
    label: string;
    periodStart: Date;
    periodEnd: Date;
    dueDate: Date;
    amount: number;
}

export const buildBillingSchedule = (p: {
    start: Date;
    endDate: Date;
    oneTimePrice: number;
    monthlyMaintenance: number;
    months: number;
}): ScheduleLine[] => {
    const lines: ScheduleLine[] = [];

    if (p.oneTimePrice > 0) {
        lines.push({
            kind: 'one_time', sequence: 0, label: 'One-time fee',
            periodStart: p.start, periodEnd: p.endDate, dueDate: p.start,
            amount: roundMoney(p.oneTimePrice),
        });
    }

    if (p.monthlyMaintenance > 0) {
        for (let i = 1; i <= p.months; i++) {
            const periodStart = addMonthsUTC(p.start, i - 1);
            const naturalEnd = addDays(addMonthsUTC(p.start, i), -1);
            const periodEnd = new Date(Math.max(periodStart.getTime(), Math.min(naturalEnd.getTime(), p.endDate.getTime())));
            lines.push({
                kind: 'maintenance', sequence: i, label: `Month ${i} of ${p.months}`,
                periodStart, periodEnd, dueDate: periodStart,
                amount: roundMoney(p.monthlyMaintenance),
            });
        }
    }
    return lines;
};

export interface InvoiceSummaryTotals {
    count: number;
    totalInvoiced: number;
    totalPaid: number;
    outstanding: number;
    upcoming: number;
    balance: number;
    overdueCount: number;
    overdueAmount: number;
    draftCount: number;
    draftTotal: number;
}

export const summarizeInvoices = (invoices: (InvoiceMoneyLike & { total?: number })[], now: Date = new Date()): InvoiceSummaryTotals => {
    const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const dayEnd = dayStart + DAY_MS - 1;
    const dueTime = (i: InvoiceMoneyLike) => (i.dueDate ? new Date(i.dueDate).getTime() : 0);

    const billed = invoices.filter((i) => i.status === 'issued' || i.status === 'paid');
    const drafts = invoices.filter((i) => i.status === 'draft');
    const owing = billed.filter((i) => invoiceBalanceDue(i) > 0);

    const sumBalance = (list: InvoiceMoneyLike[]) => roundMoney(list.reduce((a, i) => a + invoiceBalanceDue(i), 0));
    const dueNow = owing.filter((i) => dueTime(i) <= dayEnd);
    const later = owing.filter((i) => dueTime(i) > dayEnd);
    const overdue = owing.filter((i) => dueTime(i) < dayStart);

    return {
        count: billed.length,
        totalInvoiced: roundMoney(billed.reduce((a, i) => a + toNumber(i.total, 0), 0)),
        totalPaid: roundMoney(billed.reduce((a, i) => a + invoiceAmountPaid(i), 0)),
        outstanding: sumBalance(dueNow),
        upcoming: sumBalance(later),
        balance: sumBalance(owing),
        overdueCount: overdue.length,
        overdueAmount: sumBalance(overdue),
        draftCount: drafts.length,
        draftTotal: roundMoney(drafts.reduce((a, i) => a + toNumber(i.total, 0), 0)),
    };
};
