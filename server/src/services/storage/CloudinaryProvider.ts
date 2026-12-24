import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { StorageProvider } from './types';

const configure = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    return cloudinary;
};

export const cloudinaryProvider: StorageProvider = {
    name: 'cloudinary',

    upload(buffer, folder) {
        return new Promise((resolve, reject) => {
            const stream = configure().uploader.upload_stream(
                { folder, resource_type: 'image' },
                (error, result: UploadApiResponse | undefined) => {
                    if (error || !result) {
                        return reject(error ?? new Error('Cloudinary upload failed'));
                    }
                    resolve({ url: result.secure_url, publicId: result.public_id });
                }
            );
            stream.end(buffer);
        });
    },

    async remove(publicId) {
        await configure().uploader.destroy(publicId, { resource_type: 'image' });
    },

    async removeFolder(folder) {
        // Cloudinary deletes a limited number per call and sets "partial" when more remain
        let cursor: string | undefined;
        do {
            const result = await configure().api.delete_resources_by_prefix(`${folder}/`, { next_cursor: cursor });
            cursor = result.partial ? result.next_cursor : undefined;
        } while (cursor);
    },

    publicIdFromUrl(url) {
        const cloud = process.env.CLOUDINARY_CLOUD_NAME;
        if (!cloud || !url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)) return null;
        const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+(?:\?.*)?$/);
        return match ? match[1] : null;
    },
};