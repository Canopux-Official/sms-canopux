import { Response } from 'express';
import { AuthRequest } from '../middlewares/verifyAuth';
import Organization from '../models/Organization';
import { deleteFromCloudinary } from '../utils/cloudinary.services';


const DEFAULT_BRANDING = {
    logoUrl: '',
    logoPublicId: '',
    faviconUrl: '',
    faviconPublicId: '',
    primaryColor: '#2563EB',
    secondaryColor: '#1E293B',
    fontFamily: 'Inter',
};

const ALLOWED_FONTS = [
    'Inter',
    'Roboto',
    'Poppins',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Nunito',
    'Source Sans 3',
];

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const isValidUrl = (value: string): boolean => {
    if (value.startsWith('/')) return true;
    try {
        const u = new URL(value);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
        return false;
    }
};

const withDefaults = (branding: any = {}) => ({
    logoUrl: branding?.logoUrl || DEFAULT_BRANDING.logoUrl,
    logoPublicId: branding?.logoPublicId || DEFAULT_BRANDING.logoPublicId,
    faviconUrl: branding?.faviconUrl || DEFAULT_BRANDING.faviconUrl,
    faviconPublicId: branding?.faviconPublicId || DEFAULT_BRANDING.faviconPublicId,
    primaryColor: branding?.primaryColor || DEFAULT_BRANDING.primaryColor,
    secondaryColor: branding?.secondaryColor || DEFAULT_BRANDING.secondaryColor,
    fontFamily: branding?.fontFamily || DEFAULT_BRANDING.fontFamily,
});

const formatOrg = (org: any) => ({
    name: org.name,
    slug: org.slug,
    subdomain: org.subdomain,
    branding: withDefaults(org.branding),
});

export const getBranding = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const organizationId = req.user?.organizationId;

        const org = await Organization.findById(organizationId).select('name slug username subdomain branding');

        if (!org) {
            res.status(404).json({
                success: false,
                message: 'Organization not found'
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: formatOrg(org),
            defaults: DEFAULT_BRANDING,
            allowedFonts: ALLOWED_FONTS
        });
    } catch (error: any) {
        console.error('Error fetching branding:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to fetch branding',
            error: error.message
        });
    }
};

export const updateBranding = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const organizationId = req.user?.organizationId;
        const { name, branding } = req.body;

        const updates: Record<string, any> = {};
        const errors: string[] = [];

        if (name !== undefined) {
            if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
                errors.push('name must be between 2 and 100 characters');
            } else {
                updates.name = name.trim();
            }
        }

        if (branding !== undefined) {
            if (typeof branding !== 'object' || branding === null || Array.isArray(branding)) {
                errors.push('branding must be an object');
            } else {
                const {
                    logoUrl,
                    logoPublicId,
                    faviconUrl,
                    faviconPublicId,
                    primaryColor,
                    secondaryColor,
                    fontFamily,
                } = branding;

                for (const [key, value] of [['logoUrl', logoUrl], ['faviconUrl', faviconUrl]] as const) {
                    if (value === undefined) continue;
                    if (typeof value !== 'string' || (value !== '' && !isValidUrl(value))) {
                        errors.push(`branding.${key} must be a valid URL or path`);
                    } else {
                        updates[`branding.${key}`] = value;
                    }
                }

                for (const [key, value] of [['logoPublicId', logoPublicId], ['faviconPublicId', faviconPublicId]] as const) {
                    if (value === undefined) continue;
                    if (typeof value !== 'string') {
                        errors.push(`branding.${key} must be a string`);
                    } else {
                        updates[`branding.${key}`] = value.trim();
                    }
                }

                // If URL is explicitly cleared without passing publicId, clear the publicId too
                if (logoUrl === '' && logoPublicId === undefined) {
                    updates['branding.logoPublicId'] = '';
                }
                if (faviconUrl === '' && faviconPublicId === undefined) {
                    updates['branding.faviconPublicId'] = '';
                }

                for (const [key, value] of [['primaryColor', primaryColor], ['secondaryColor', secondaryColor]] as const) {
                    if (value === undefined) continue;
                    if (typeof value !== 'string' || (value !== '' && !HEX_COLOR_REGEX.test(value))) {
                        errors.push(`branding.${key} must be a hex color like #2563EB`);
                    } else {
                        updates[`branding.${key}`] = value;
                    }
                }

                if (fontFamily !== undefined) {
                    if (typeof fontFamily !== 'string' || (fontFamily !== '' && !ALLOWED_FONTS.includes(fontFamily))) {
                        errors.push(`branding.fontFamily must be one of: ${ALLOWED_FONTS.join(', ')}`);
                    } else {
                        updates['branding.fontFamily'] = fontFamily;
                    }
                }
            }
        }

        if (errors.length > 0) {
            res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors
            });
            return;
        }

        if (Object.keys(updates).length === 0) {
            res.status(400).json({
                success: false,
                message: 'No valid fields provided to update'
            });
            return;
        }

        const existingOrg = await Organization.findById(organizationId).select('branding');
        if (!existingOrg) {
            res.status(404).json({
                success: false,
                message: 'Organization not found'
            });
            return;
        }

        const prevLogoId = existingOrg.branding?.logoPublicId;
        const nextLogoId = updates['branding.logoPublicId'];
        if (nextLogoId !== undefined && prevLogoId && prevLogoId !== nextLogoId) {
            try {
                await deleteFromCloudinary(prevLogoId);
            } catch (cleanupErr) {
                console.error('Failed to delete old logo from Cloudinary:', cleanupErr);
            }
        }

        const prevFaviconId = existingOrg.branding?.faviconPublicId;
        const nextFaviconId = updates['branding.faviconPublicId'];
        if (nextFaviconId !== undefined && prevFaviconId && prevFaviconId !== nextFaviconId) {
            try {
                await deleteFromCloudinary(prevFaviconId);
            } catch (cleanupErr) {
                console.error('Failed to delete old favicon from Cloudinary:', cleanupErr);
            }
        }

        const org = await Organization.findByIdAndUpdate(
            organizationId,
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
        ).select('name slug username subdomain branding');

        if (!org) {
            res.status(404).json({
                success: false,
                message: 'Organization not found'
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Branding updated successfully',
            data: formatOrg(org)
        });
    } catch (error: any) {
        console.error('Error updating branding:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to update branding',
            error: error.message
        });
    }
};