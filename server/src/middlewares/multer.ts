import { NextFunction, Request, Response } from 'express';
import multer from 'multer';

const MAX_IMAGE_MB = 4;

const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
    'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
    'image/avif': (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' && /^avi[fs]$/.test(b.subarray(8, 12).toString('latin1')),
};

const WRONG_TYPE = 'Only JPEG, PNG, WEBP and AVIF images are allowed.';

const parser = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1, fields: 20 },
    fileFilter: (_req, file, cb) => {
        if (!SIGNATURES[file.mimetype]) {
            cb(new Error(WRONG_TYPE));
            return;
        }
        cb(null, true);
    },
});

const fail = (res: Response, message: string) => res.status(400).json({ success: false, message });

export const imageUpload = {
    single: (field: string) => (req: Request, res: Response, next: NextFunction) => {
        parser.single(field)(req, res, (error: unknown) => {
            if (error instanceof multer.MulterError) {
                fail(res, error.code === 'LIMIT_FILE_SIZE'
                    ? `This image is larger than ${MAX_IMAGE_MB} MB. Please choose a smaller one.`
                    : 'Please upload one image at a time.');
                return;
            }
            if (error) {
                fail(res, error instanceof Error && error.message === WRONG_TYPE ? WRONG_TYPE : 'Could not read this image.');
                return;
            }
            if (req.file && !SIGNATURES[req.file.mimetype](req.file.buffer)) {
                fail(res, 'This file is not a real image. Please choose a JPEG, PNG, WEBP or AVIF image.');
                return;
            }
            next();
        });
    },
};
