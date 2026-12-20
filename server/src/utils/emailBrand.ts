// Logos shown at the bottom of every email. Email apps need a public PNG, so the files are
// served by the product page (sms-landing/public/email).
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
