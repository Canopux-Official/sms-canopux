// server/src/services/instituteAddressService.ts
//
// Gives every institute its own web address on Vercel. DNS for *.vidyorbit.canopux.org already
// points at Vercel, but Hostinger has no NS records, so Vercel cannot make one certificate for all
// institutes. Each address is added to the institute app's project and gets its own certificate.
//
// Needs VERCEL_API_TOKEN, which is set on the live server only. Without it (local development)
// nothing is sent to Vercel.

/** Institutes live at <slug>.INSTITUTE_DOMAIN. The client and master admin have their own copy. */
export const INSTITUTE_DOMAIN = 'vidyorbit.canopux.org';

const PROJECT = process.env.VERCEL_INSTITUTE_PROJECT || 'sms-canopux-18ui';
const TEAM = process.env.VERCEL_TEAM_ID || 'team_8r5Y4YU8TC50BADLoW03b5Ba';

export type AddressStatus = 'live' | 'pending' | 'not_configured';

const token = () => (process.env.VERCEL_API_TOKEN || '').trim();
const hostFor = (slug: string) => `${slug}.${INSTITUTE_DOMAIN}`;

async function vercel(method: string, path: string, body?: object) {
  const res = await fetch(`https://api.vercel.com${path}?teamId=${TEAM}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(40_000),
  });
  const data: any = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, message: data?.error?.message || `Vercel answered ${res.status}` };
}

/** Adds the address to the institute app. Safe to call again for an address that is already there. */
export async function addInstituteAddress(slug: string): Promise<void> {
  if (!token()) return;
  const added = await vercel('POST', `/v10/projects/${PROJECT}/domains`, { name: hostFor(slug) });
  if (added.ok) return;
  const existing = await vercel('GET', `/v9/projects/${PROJECT}/domains/${hostFor(slug)}`);
  if (!existing.ok) throw new Error(added.message);
}

/** Adds the address and asks for its certificate, unless it already opens. */
export async function setUpInstituteAddress(slug: string): Promise<AddressStatus> {
  if (!token()) return 'not_configured';
  await addInstituteAddress(slug);
  if (await opens(slug)) return 'live';
  const cert = await vercel('POST', '/v8/certs', { cns: [hostFor(slug)] });
  if (!cert.ok) throw new Error(cert.message);
  return getInstituteAddressStatus(slug);
}

export async function removeInstituteAddress(slug: string): Promise<void> {
  if (!token()) return;
  const removed = await vercel('DELETE', `/v9/projects/${PROJECT}/domains/${hostFor(slug)}`);
  if (!removed.ok && removed.status !== 404) throw new Error(removed.message);
}

/** Opening the address over https fails until its certificate exists. */
async function opens(slug: string): Promise<boolean> {
  try {
    return (await fetch(`https://${hostFor(slug)}/robots.txt`, { signal: AbortSignal.timeout(6_000) })).ok;
  } catch {
    return false;
  }
}

export async function getInstituteAddressStatus(slug: string): Promise<AddressStatus> {
  if (!token()) return 'not_configured';
  return (await opens(slug)) ? 'live' : 'pending';
}
