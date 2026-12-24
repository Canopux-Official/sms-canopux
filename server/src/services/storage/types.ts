export interface StoredImage {
    url: string;
    publicId: string;
}

export interface StorageProvider {
    name: string;
    upload(buffer: Buffer, folder: string, contentType: string): Promise<StoredImage>;
    remove(publicId: string): Promise<void>;
    removeFolder(folder: string): Promise<void>;
    publicIdFromUrl(url: string): string | null;
}
