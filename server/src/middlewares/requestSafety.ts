import { NextFunction, Request, Response } from 'express';

const hasOperator = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(hasOperator);
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([key, inner]) => key.startsWith('$') || hasOperator(inner));
  }
  return false;
};

export const rejectOperators = (req: Request, res: Response, next: NextFunction): void => {
  if (hasOperator(req.body) || hasOperator(req.query)) {
    res.status(400).json({ success: false, message: 'Invalid request' });
    return;
  }
  next();
};

const LINK_FIELD = /(link|url|image|photo|facebook|instagram|linkedin|twitter)$/i;
const UNSAFE_LINK = /^(javascript:|vbscript:|file:|data:(?!image\/))/i;

const hasUnsafeLink = (value: unknown, field = ''): boolean => {
  if (typeof value === 'string') return LINK_FIELD.test(field) && UNSAFE_LINK.test(value.replace(/[\u0000-\u0020]+/g, ''));
  if (Array.isArray(value)) return value.some((inner) => hasUnsafeLink(inner, field));
  if (value && typeof value === 'object') return Object.entries(value).some(([key, inner]) => hasUnsafeLink(inner, key));
  return false;
};

export const rejectUnsafeLinks = (req: Request, res: Response, next: NextFunction): void => {
  if (hasUnsafeLink(req.body)) {
    res.status(400).json({ success: false, message: 'Please use a normal web link that starts with https://' });
    return;
  }
  next();
};

export const hideServerErrors = (_req: Request, res: Response, next: NextFunction): void => {
  const send = res.json.bind(res);
  res.json = (body?: any) => {
    if (res.statusCode >= 500 && body && typeof body === 'object' && 'error' in body) {
      const { error: _hidden, ...rest } = body;
      return send(rest);
    }
    return send(body);
  };
  next();
};
