export interface Branding {
    logoUrl: string;
    logoPublicId?: string;
    faviconUrl: string;
    faviconPublicId?: string;
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
}
export interface BrandingData {
    name: string;
    slug: string;
    subdomain: string;
    branding: Branding;
}

export interface BrandingResponse {
    success: boolean;
    data: BrandingData;
    defaults: Branding;
    allowedFonts: string[];
}

export interface BrandingFormData {
    name: string;
    branding: Branding;
}
