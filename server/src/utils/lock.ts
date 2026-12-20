import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import Lock from '../models/Lock';

const HOLD_MS = 5 * 60 * 1000;
const WAIT_MS = 10 * 1000;
const RETRY_MS = 120;

export const BUSY_MESSAGE = 'Someone else is saving this right now. Please try again in a moment.';

export class BusyError extends Error {}

const acquire = async (key: string): Promise<() => Promise<void>> => {
  const owner = crypto.randomUUID();
  const giveUpAt = Date.now() + WAIT_MS;
  for (;;) {
    const now = new Date();
    try {
      await Lock.findOneAndUpdate(
        { _id: key, expiresAt: { $lte: now } },
        { $set: { owner, expiresAt: new Date(now.getTime() + HOLD_MS) } },
        { upsert: true }
      );
      return async () => {
        await Lock.deleteOne({ _id: key, owner }).catch((error) => console.error('Could not release lock:', error));
      };
    } catch (error: any) {
      if (error?.code !== 11000) throw error;
      if (Date.now() >= giveUpAt) throw new BusyError(BUSY_MESSAGE);
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS + Math.random() * RETRY_MS));
    }
  }
};

export const withLock = async <T>(key: string, work: () => Promise<T>): Promise<T> => {
  const release = await acquire(key);
  try {
    return await work();
  } finally {
    await release();
  }
};

export const oneAtATime = (keyFor: (req: any) => string) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const release = await acquire(keyFor(req));
      const send = res.json.bind(res);
      res.json = (body?: any) => {
        res.json = send;
        release().finally(() => send(body));
        return res;
      };
    } catch (error) {
      if (!(error instanceof BusyError)) console.error('Lock error:', error);
      res.status(error instanceof BusyError ? 409 : 503).json({ success: false, message: BUSY_MESSAGE });
      return;
    }
    next();
  };
