import Organization from '../../models/Organization';
import Student from '../../models/Student';
import LandingPage from '../../models/LandingPage';

import { s3Provider } from './s3Provider';
import { StorageProvider, StoredImage } from './types';
import { cloudinaryProvider } from './CloudinaryProvider';

export type { StorageProvider, StoredImage };

// To add a provider: write one file like s3Provider.ts and add it here
export const providers: Record<string, StorageProvider> = {
    cloudinary: cloudinaryProvider,
    s3: s3Provider,
};

export const getProvider = (name = process.env.STORAGE_PROVIDER || 'cloudinary'): StorageProvider => {
    const provider = providers[name];
    if (!provider) throw new Error(`Unknown storage provider "${name}"`);
    return provider;
};

// Every folder that holds an institute's images. vidyorbit/ is from the old direct upload.
const orgFolders = (orgId: string) =>
    ['students', 'landing-page', 'branding', 'vidyorbit'].map((root) => `${root}/${orgId}`);

/** New uploads always go to the provider chosen in STORAGE_PROVIDER. */
export const uploadImage = (file: { buffer: Buffer; mimetype: string }, folder: string): Promise<StoredImage> =>
    getProvider().upload(file.buffer, folder, file.mimetype);

/** Finds which provider holds an image, so images from an old provider can still be deleted. */
const locate = (url?: string | null, publicId?: string | null) => {
    if (url) {
        for (const provider of Object.values(providers)) {
            const id = provider.publicIdFromUrl(String(url));
            if (id) return { provider, publicId: id };
        }
        return null;
    }
    return publicId ? { provider: getProvider(), publicId: String(publicId) } : null;
};

export const publicIdFromUrl = (url?: string | null): string | undefined =>
    url ? locate(url)?.publicId : undefined;

const isUsed = async (orgId: string, publicId: string): Promise<boolean> => {
    const escaped = publicId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const url = new RegExp(`/${escaped}(\\.[a-zA-Z0-9]+)?(\\?.*)?$`);
    const anyOf = (urlFields: string[], idFields: string[]) => [
        ...urlFields.map((field) => ({ [field]: url })),
        ...idFields.map((field) => ({ [field]: publicId })),
    ];

    const found = await Promise.all([
        Student.exists({ organizationId: orgId, $or: anyOf(['profilePhoto'], ['profilePhotoPublicId']) }),
        LandingPage.exists({
            organizationId: orgId,
            $or: anyOf(
                ['hero.image', 'faculty.image', 'results.image', 'gallery.url'],
                ['hero.imagePublicId', 'faculty.imagePublicId', 'results.imagePublicId', 'gallery.publicId']
            ),
        }),
        Organization.exists({
            _id: orgId,
            $or: anyOf(['branding.logoUrl', 'branding.faviconUrl'], ['branding.logoPublicId', 'branding.faviconPublicId']),
        }),
    ]);
    return found.some(Boolean);
};

/**
 * The only way the app deletes an image. It deletes only when the file
 * belongs to this institute AND nothing saved in the database still uses it.
 * A failure is logged and never breaks the request.
 */
export const deleteImageIfUnused = async (
    orgId: unknown,
    url?: string | null,
    publicId?: string | null
): Promise<void> => {
    try {
        const organizationId = String(orgId || '');
        const found = locate(url, publicId);
        if (!organizationId || !found) return;

        const owned = orgFolders(organizationId).some((folder) => found.publicId.startsWith(`${folder}/`));
        if (!owned || found.publicId.split('/').includes('..')) return;
        if (await isUsed(organizationId, found.publicId)) return;

        await found.provider.remove(found.publicId);
    } catch (error) {
        console.error('Failed to delete image:', error);
    }
};

/** For deleting a whole institute. Cleans every provider that is set up. */
export const deleteOrgImages = async (orgId: unknown): Promise<void> => {
    const organizationId = String(orgId || '');
    if (!/^[0-9a-fA-F]{24}$/.test(organizationId)) return;

    const setUp = Object.values(providers).filter((p) =>
        p.name === 's3' ? process.env.S3_BUCKET : process.env.CLOUDINARY_CLOUD_NAME
    );
    for (const provider of setUp) {
        for (const folder of orgFolders(organizationId)) {
            await provider.removeFolder(folder).catch((error) =>
                console.error(`Failed to delete ${provider.name} folder ${folder}:`, error)
            );
        }
    }
};