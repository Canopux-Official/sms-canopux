import { slugFromHost } from '../seo/instituteSeo';
import { getSavedInstitute, isPhoneApp } from './phoneApp';

export function getOrgSlug(): string {
    if (isPhoneApp) return getSavedInstitute()?.slug ?? '';

    const hostname = window.location.hostname;

    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return import.meta.env.VITE_DEV_ORG_SLUG || '';
    }

    const slug = slugFromHost(hostname);
    if (slug) return slug;

    const parts = hostname.split('.');
    return parts.length > 2 ? parts[0] : '';
}
