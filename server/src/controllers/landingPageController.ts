
import express from 'express';
import LandingPage from '../models/LandingPage';
import Organization from '../models/Organization';
import connectDB from '../config/db';
import { TenantRequest } from '../middlewares/resolveTenant';
import { AuthRequest } from '../middlewares/verifyAuth';
import { deleteImageIfUnused, publicIdFromUrl, StoredImage, uploadImage } from '../services/storage';


const SAMPLE_TEXT = /Example Coaching Center|^Transform Your Academic Excellence$/;
const withoutSample = (text?: string | null) => (text && SAMPLE_TEXT.test(text) ? '' : text || '');

type MediaItemInput = {
    _id?: string;
    image?: string;
    imagePublicId?: string;
    url?: string;
    publicId?: string;
    [key: string]: any;
};

const parseMaybeJson = <T>(value: unknown, fallback: T): T => {
    if (typeof value === 'string') {
        try {
            return JSON.parse(value) as T;
        } catch {
            return fallback;
        }
    }
    return (value as T) ?? fallback;
};

// Every image a landing page points to
const imagesOf = (page: any): { url?: string; publicId?: string }[] => [
    { url: page?.hero?.image, publicId: page?.hero?.imagePublicId },
    ...[...(page?.faculty || []), ...(page?.results || [])].map((item: any) => ({
        url: item.image,
        publicId: item.imagePublicId,
    })),
    ...(page?.gallery || []).map((item: any) => ({ url: item.url, publicId: item.publicId })),
];

const getLandingPage = async (req: TenantRequest, res: express.Response): Promise<void> => {
    try {
        await connectDB();

        const [landingPage, org] = await Promise.all([
            LandingPage.findOne({ organizationId: req.organizationId }),
            Organization.findById(req.organizationId)
                .select('name slug username branding websiteEnabled')
                .lean(),
        ]);

        const organization = org
            ? {
                _id: org._id,
                name: org.name,
                slug: org.slug,
                code: org.username || org.slug,
                branding: org.branding || {},
                websiteEnabled: org.websiteEnabled !== false,
            }
            : null;

        if (organization && !organization.websiteEnabled) {
            res.status(200).json({ success: true, data: {}, organization });
            return;
        }

        if (!landingPage) {
            res.status(200).json({
                success: true,
                data: {
                    hero: { heading: '', subheading: '', stats: [] },
                    courses: [],
                    faculty: [],
                    results: [],
                    faqs: [],
                    footer: { phones: [], email: '', address: '', socialLinks: {} },
                    gallery: [],
                },
                organization,
            });
            return;
        }

        if (landingPage.hero) {
            landingPage.hero.heading = withoutSample(landingPage.hero.heading);
            landingPage.hero.subheading = withoutSample(landingPage.hero.subheading);
        }
        if (landingPage.footer) {
            landingPage.footer.copyrightText = withoutSample(landingPage.footer.copyrightText);
        }

        res.status(200).json({ success: true, data: landingPage, organization });
    } catch (error: any) {
        console.error('Error fetching landing page:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch landing page content',
            error: error.message,
        });
    }
};

const updateLandingPage = async (req: AuthRequest, res: express.Response): Promise<void> => {
    let uploadedHero: StoredImage | undefined;

    try {
        await connectDB();

        const orgId = req.user?.organizationId;
        if (!orgId) {
            res.status(401).json({ success: false, message: 'Organization context missing' });
            return;
        }

        const existing: any = await LandingPage.findOne({ organizationId: orgId }).lean();

        const heroInput = parseMaybeJson<any>(req.body.hero, existing?.hero || {});
        const courses = parseMaybeJson<any[]>(req.body.courses, existing?.courses || []);
        const facultyInput = parseMaybeJson<MediaItemInput[]>(req.body.faculty, existing?.faculty || []);
        const facultyStats = parseMaybeJson<any[]>(req.body.facultyStats, existing?.facultyStats || []);
        const resultsInput = parseMaybeJson<MediaItemInput[]>(req.body.results, existing?.results || []);
        const faqs = parseMaybeJson<any[]>(req.body.faqs, existing?.faqs || []);
        const galleryInput = parseMaybeJson<MediaItemInput[]>(req.body.gallery, existing?.gallery || []);
        const footer = parseMaybeJson<any>(req.body.footer, existing?.footer || {});
        const seo = parseMaybeJson<any>(req.body.seo, existing?.seo || {});

        // Optional single hero file if sent via multipart/form-data
        const filesMap = (req.files as Record<string, Express.Multer.File[]> | undefined) || {};
        const heroFile = req.file || filesMap.heroImage?.[0];

        let nextHeroImage = heroInput?.image ?? existing?.hero?.image ?? '';

        if (heroFile) {
            uploadedHero = await uploadImage(heroFile, `landing-page/${orgId}/hero`);
            nextHeroImage = uploadedHero.url;
        }

        const withImageId = (item: MediaItemInput) => ({
            ...item,
            image: item.image ?? '',
            imagePublicId: publicIdFromUrl(item.image),
        });
        const faculty = facultyInput.map(withImageId);
        const results = resultsInput.map(withImageId);
        const nextGallery = galleryInput.map((g) => ({
            url: g.url,
            publicId: publicIdFromUrl(g.url),
        }));

        const updatedLandingPage = await LandingPage.findOneAndUpdate(
            { organizationId: orgId },
            {
                organizationId: orgId,
                hero: {
                    ...heroInput,
                    image: nextHeroImage,
                    imagePublicId: publicIdFromUrl(nextHeroImage),
                },
                courses,
                faculty,
                facultyStats,
                results,
                faqs,
                footer,
                gallery: nextGallery,
                seo,
            },
            { returnDocument: 'after', upsert: true, runValidators: true }
        );

        // Delete removed or replaced images only after the database save succeeds
        const kept = new Set(imagesOf(updatedLandingPage).map((image) => image.url));
        await Promise.all(
            imagesOf(existing)
                .filter((image) => image.url && !kept.has(image.url))
                .map((image) => deleteImageIfUnused(orgId, image.url, image.publicId))
        );

        res.status(200).json({
            success: true,
            message: 'Landing page updated successfully',
            data: updatedLandingPage,
        });
    } catch (error: any) {
        // Remove the file uploaded by this failed request
        if (uploadedHero) {
            await deleteImageIfUnused(req.user?.organizationId, uploadedHero.url, uploadedHero.publicId);
        }

        console.error('Error updating landing page:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to update landing page',
            error: error.message,
        });
    }
};

const uploadLandingImage = async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        await connectDB();

        const orgId = req.user?.organizationId;
        if (!orgId) {
            res.status(401).json({ success: false, message: 'Organization context missing' });
            return;
        }

        if (!req.file) {
            res.status(400).json({ success: false, message: 'Image file is required' });
            return;
        }

        const section = ['hero', 'faculty', 'results', 'gallery'].includes(req.body.section)
            ? req.body.section
            : 'gallery';

        const uploaded = await uploadImage(req.file, `landing-page/${orgId}/${section}`);

        // Removes an earlier upload that was never saved
        await deleteImageIfUnused(orgId, req.body.previousUrl, req.body.previousPublicId);

        res.status(200).json({
            success: true,
            data: {
                url: uploaded.url,
                publicId: uploaded.publicId,
            },
        });
    } catch (error: any) {
        console.error('Error uploading landing page image:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload image',
            error: error.message,
        });
    }
};

const deleteLandingImage = async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        await connectDB();

        const orgId = req.user?.organizationId;
        if (!orgId) {
            res.status(401).json({ success: false, message: 'Organization context missing' });
            return;
        }

        const { url, publicId } = req.body;
        if (!url && !publicId) {
            res.status(400).json({ success: false, message: 'publicId or url is required' });
            return;
        }

        if (req.body.removeFromGallery) {
            const match = [...(publicId ? [{ publicId }] : []), ...(url ? [{ url }] : [])];
            await LandingPage.updateOne(
                { organizationId: orgId },
                { $pull: { gallery: { $or: match } } }
            );
        }

        await deleteImageIfUnused(orgId, url, publicId);

        res.status(200).json({ success: true, message: 'Image deleted successfully' });
    } catch (error: any) {
        console.error('Error deleting landing page image:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete image',
            error: error.message,
        });
    }
};

export default {
    getLandingPage,
    updateLandingPage,
    uploadLandingImage,
    deleteLandingImage,
};