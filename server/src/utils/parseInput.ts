export const isBlank = (v: unknown): boolean => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

export const parseDate = (v: unknown): Date | null => {
    if (v === undefined || v === null || v === '') return null;
    const d = new Date(v as any);
    return Number.isNaN(d.getTime()) ? null : d;
};

export const cleanText = (v: unknown, max: number): string => String(v ?? '').trim().slice(0, max);

export const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const pageParams = (page: unknown, limit: unknown): { pageNum: number; limitNum: number } => ({
    pageNum: Math.max(1, parseInt(String(page), 10) || 1),
    limitNum: Math.min(200, Math.max(1, parseInt(String(limit), 10) || 20)),
});
