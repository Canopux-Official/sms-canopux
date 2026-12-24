export interface StoredImage {
    url: string;
    publicId: string;
}

/** Every storage provider must be able to do these. */
export interface StorageProvider {
    name: string;
    upload(buffer: Buffer, folder: string, contentType: string): Promise<StoredImage>;
    remove(publicId: string): Promise<void>;
    removeFolder(folder: string): Promise<void>;
    /** The ID of the file if this URL belongs to this provider, otherwise null. */
    publicIdFromUrl(url: string): string | null;
}