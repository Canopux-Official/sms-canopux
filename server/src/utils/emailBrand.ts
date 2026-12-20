import { INSTITUTE_DOMAIN } from '../services/instituteAddressService';

const ON_PLAY_STORE = false;
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.canopux.vidyorbit';

export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const BASE = 'https://vidyorbit.canopux.org';

export const emailBrandFooter = `
      <div style="padding: 18px 15px; text-align: center; background-color: #ffffff; border-top: 1px solid #eeeeee; font-size: 12px; color: #777777;">
        <a href="${BASE}" style="color: #777777; text-decoration: none;">
          <span style="vertical-align: middle;">Powered by</span>
          <img src="${BASE}/email/vidyorbit.png" alt="Vidyorbit" width="90" height="17" style="vertical-align: middle; border: 0; margin: 0 4px;" />
          <span style="vertical-align: middle;">by</span>
          <img src="${BASE}/email/canopux.png" alt="Canopux" width="73" height="12" style="vertical-align: middle; border: 0; margin-left: 4px;" />
        </a>
      </div>`;

export const loginUrl = (slug: string) => `https://${slug}.${INSTITUTE_DOMAIN}/login`;

const appName = ON_PLAY_STORE
  ? `<a href="${PLAY_STORE_URL}" style="color: #2E7D32;">Vidyorbit app</a>`
  : 'Vidyorbit app (coming soon on Play Store)';

export const emailLoginGuide = (slug: string, code: string) => `
      <div style="padding: 20px 30px; border-top: 1px solid #eeeeee; font-size: 13px; line-height: 1.7; color: #555555;">
        <strong style="color: #333333;">Two ways to log in</strong><br/>
        On the web: <a href="${loginUrl(slug)}" style="color: #2E7D32;">${loginUrl(slug).replace('https://', '')}</a><br/>
        On your phone: open the ${appName}, tap "Login to my institute" and enter the institute code <strong style="color: #333333;">${code}</strong>. You need it only once.
      </div>`;
