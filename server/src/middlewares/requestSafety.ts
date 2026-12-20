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
