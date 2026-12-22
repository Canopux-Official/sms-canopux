import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
    api_key: process.env.CLOUDINARY_API_KEY!,
    api_secret: process.env.CLOUDINARY_API_SECRET!,
});

export interface UploadResult {
    url: string;
    publicId: string;
}

export const uploadBufferToCloudinary = (
    buffer: Buffer,
    folder: string
): Promise<UploadResult> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: 'image',
            },
            (error, result: UploadApiResponse | undefined) => {
                if (error || !result) {
                    return reject(error ?? new Error('Cloudinary upload failed'));
                }
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                });
            }
        );
        stream.end(buffer);
    });
};

export const deleteFromCloudinary = async (publicId?: string | null): Promise<void> => {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
};

export const extractCloudinaryPublicId = (url?: string | null): string | null => {
    if (!url) return null;
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+(?:\?.*)?$/);
    return match ? match[1] : null;
};

export const resolveAssetPublicId = (
    publicId?: string | null,
    url?: string | null
): string | null => publicId || extractCloudinaryPublicId(url);