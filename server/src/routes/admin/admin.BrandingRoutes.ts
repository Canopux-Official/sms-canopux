import { Router, Response } from 'express';
import { getBranding, updateBranding } from '../../controllers/BrandingAdminController';
import verifyAuth, { AuthRequest } from '../../middlewares/verifyAuth';
import requireSuperAdmin from '../../middlewares/requireSuperAdmin';
import { imageUpload } from '../../middlewares/multer';
import {
    uploadBufferToCloudinary,
    deleteFromCloudinary,
    resolveAssetPublicId,
} from '../../utils/cloudinary.services'; // adjust path to match your file

const router = Router();

router.get('/', verifyAuth, requireSuperAdmin, getBranding);
router.put('/', verifyAuth, requireSuperAdmin, updateBranding);

router.post(
    '/upload-image',
    verifyAuth,
    requireSuperAdmin,
    imageUpload.single('image'),
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            if (!req.file) {
                res.status(400).json({ success: false, message: 'Image file is required' });
                return;
            }

            const orgId = String(req.user?.organizationId || 'org');
            const target = req.body?.target === 'favicon' ? 'favicon' : 'logo';
            const folder = `branding/${orgId}/${target}`;

            const uploaded = await uploadBufferToCloudinary(req.file.buffer, folder);

            const previousPublicId = resolveAssetPublicId(
                req.body?.previousPublicId as string | undefined,
                req.body?.previousUrl as string | undefined
            );

            if (previousPublicId && previousPublicId !== uploaded.publicId) {
                try {
                    await deleteFromCloudinary(previousPublicId);
                } catch (cleanupErr) {
                    console.error('Failed to delete previous branding asset:', cleanupErr);
                }
            }

            res.status(200).json({
                success: true,
                data: {
                    url: uploaded.url,
                    publicId: uploaded.publicId,
                },
            });
        } catch (error: any) {
            console.error('Branding image upload error:', error);
            res.status(500).json({
                success: false,
                message: error?.message || 'Failed to upload branding image',
            });
        }
    }
);

router.delete(
    '/delete-image',
    verifyAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response): Promise<void> => {
        try {
            const { publicId, url } = req.body as { publicId?: string; url?: string };
            const resolvedId = resolveAssetPublicId(publicId, url);

            if (!resolvedId) {
                res.status(400).json({ success: false, message: 'publicId or url is required' });
                return;
            }

            await deleteFromCloudinary(resolvedId);
            res.status(200).json({ success: true, message: 'Branding image deleted' });
        } catch (error: any) {
            console.error('Branding image delete error:', error);
            res.status(500).json({
                success: false,
                message: error?.message || 'Failed to delete branding image',
            });
        }
    }
);

export default router;