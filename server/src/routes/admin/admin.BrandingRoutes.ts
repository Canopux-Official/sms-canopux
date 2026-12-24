import { Router, Response } from 'express';
import { getBranding, updateBranding } from '../../controllers/BrandingAdminController';
import verifyAuth, { AuthRequest } from '../../middlewares/verifyAuth';
import requireSuperAdmin from '../../middlewares/requireSuperAdmin';
import { imageUpload } from '../../middlewares/multer';
import { deleteImageIfUnused, uploadImage } from '../../services/storage';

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

            const uploaded = await uploadImage(req.file, folder);

            // Removes an earlier upload that was never saved. The saved logo is kept until "Save".
            await deleteImageIfUnused(orgId, req.body?.previousUrl, req.body?.previousPublicId);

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
            if (!publicId && !url) {
                res.status(400).json({ success: false, message: 'publicId or url is required' });
                return;
            }

            // A saved image is not touched here. It is deleted when the branding is saved.
            await deleteImageIfUnused(req.user?.organizationId, url, publicId);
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