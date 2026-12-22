import express, { Response } from 'express';
import crypto from 'crypto';
import verifyAuth, { AuthRequest } from '../../middlewares/verifyAuth';

const router = express.Router();

router.post('/sign', verifyAuth, (req: AuthRequest, res: Response) => {
    if (req.user?.role !== 'admin' && req.user?.role !== 'superadmin') {
        res.status(403).json({ success: false, message: 'Only admins can upload images' });
        return;
    }
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    const preset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
    if (!apiKey || !apiSecret || !preset) {
        res.status(503).json({ success: false, message: 'Signed uploads are not set up' });
        return;
    }
    const params: Record<string, string> = {
        folder: `vidyorbit/${req.user.organizationId}`,
        timestamp: String(Math.floor(Date.now() / 1000)),
        upload_preset: preset,
    };
    const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
    const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
    res.status(200).json({ success: true, ...params, api_key: apiKey, signature });
});

export default router;
