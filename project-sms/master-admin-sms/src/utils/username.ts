export const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9_-]{1,30}[a-z0-9])?$/;

export const sanitizeUsername = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
