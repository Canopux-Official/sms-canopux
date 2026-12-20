import RateLimit from '../models/RateLimit';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_ACCOUNT_AND_IP = 10;
const MAX_PER_ACCOUNT = 50;
const MAX_PER_IP = 300;

export const TOO_MANY_LOGINS = 'Too many login attempts. Please wait 15 minutes and try again.';

export const hit = async (key: string, retry = true): Promise<number> => {
  const now = new Date();
  const running = { $gt: ['$expiresAt', now] };
  try {
    const doc = await RateLimit.findOneAndUpdate(
      { _id: key },
      [{
        $set: {
          count: { $cond: [running, { $add: ['$count', 1] }, 1] },
          expiresAt: { $cond: [running, '$expiresAt', new Date(now.getTime() + WINDOW_MS)] },
        },
      }],
      { upsert: true, returnDocument: 'after', updatePipeline: true }
    );
    return doc!.count;
  } catch (error: any) {
    if (retry && error?.code === 11000) return hit(key, false);
    throw error;
  }
};

const keysFor = (ip: string, account: string) => ({
  pair: `login:${account}:${ip}`,
  account: `login:${account}`,
  ip: `login-ip:${ip}`,
});

export const isLoginBlocked = async (ip: string, account: string): Promise<boolean> => {
  const keys = keysFor(ip, account);
  const [pair, total, fromIp] = await Promise.all([hit(keys.pair), hit(keys.account), hit(keys.ip)]);
  return pair > MAX_PER_ACCOUNT_AND_IP || total > MAX_PER_ACCOUNT || fromIp > MAX_PER_IP;
};

export const clearLoginAttempts = async (ip: string, account: string): Promise<void> => {
  const keys = keysFor(ip, account);
  await RateLimit.deleteMany({ _id: { $in: [keys.pair, keys.account] } });
};
