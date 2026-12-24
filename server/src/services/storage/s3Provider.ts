import crypto from 'crypto';
import { DeleteObjectCommand, ListObjectsV2Command, ObjectCannedACL, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { StorageProvider } from './types';

// Works with AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2, Wasabi, MinIO

const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
};

const required = (name: string): string => {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`${name} is not set`);
    return value;
};

let client: S3Client | undefined;
const s3 = (): S3Client => {
    client ??= new S3Client({
        region: process.env.S3_REGION || 'auto',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
        credentials: {
            accessKeyId: required('S3_ACCESS_KEY_ID'),
            secretAccessKey: required('S3_SECRET_ACCESS_KEY'),
        },
        // Some S3-compatible providers reject the SDK's extra checksums
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
    });
    return client;
};

const publicBase = () => (process.env.S3_PUBLIC_URL || '').trim().replace(/\/+$/, '');

export const s3Provider: StorageProvider = {
    name: 's3',

    async upload(buffer, folder, contentType) {
        const base = publicBase() || required('S3_PUBLIC_URL');
        const key = `${folder}/${crypto.randomUUID()}.${EXTENSIONS[contentType] || 'jpg'}`;
        await s3().send(new PutObjectCommand({
            Bucket: required('S3_BUCKET'),
            Key: key,
            Body: buffer,
            ContentType: contentType,
            // Only for providers that need each file marked public (S3_ACL=public-read)
            ACL: (process.env.S3_ACL as ObjectCannedACL) || undefined,
            CacheControl: 'public, max-age=31536000, immutable',
        }));
        return { url: `${base}/${key}`, publicId: key };
    },

    async remove(publicId) {
        await s3().send(new DeleteObjectCommand({ Bucket: required('S3_BUCKET'), Key: publicId }));
    },

    async removeFolder(folder) {
        const Bucket = required('S3_BUCKET');
        let token: string | undefined;
        do {
            const page = await s3().send(new ListObjectsV2Command({ Bucket, Prefix: `${folder}/`, ContinuationToken: token }));
            for (const { Key } of page.Contents ?? []) {
                if (Key) await s3().send(new DeleteObjectCommand({ Bucket, Key }));
            }
            token = page.IsTruncated ? page.NextContinuationToken : undefined;
        } while (token);
    },

    publicIdFromUrl(url) {
        const base = publicBase();
        if (!base || !url.startsWith(`${base}/`)) return null;
        return url.slice(base.length + 1).split('?')[0] || null;
    },
};