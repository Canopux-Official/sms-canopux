// import express from 'express';
// import LandingPage from '../models/LandingPage';
// import connectDB from '../config/db';
// import { TenantRequest } from '../middlewares/resolveTenant';
// import { AuthRequest } from '../middlewares/verifyAuth';
// import Organization from '../models/Organization';

// const SAMPLE_TEXT = /Example Coaching Center|^Transform Your Academic Excellence$/;
// const withoutSample = (text?: string | null) => (text && SAMPLE_TEXT.test(text) ? '' : text || '');

// const getLandingPage = async (req: TenantRequest, res: express.Response): Promise<void> => {
//     try {
//         await connectDB();

//         const [landingPage, org] = await Promise.all([
//             LandingPage.findOne({ organizationId: req.organizationId }),
//             Organization.findById(req.organizationId)
//                 .select('name slug username branding websiteEnabled')
//                 .lean(),
//         ]);

//         const organization = org
//             ? {
//                 _id: org._id,
//                 name: org.name,
//                 slug: org.slug,
//                 code: org.username || org.slug,
//                 branding: org.branding || {},
//                 websiteEnabled: org.websiteEnabled !== false,
//             }
//             : null;

//         if (organization && !organization.websiteEnabled) {
//             res.status(200).json({ success: true, data: {}, organization });
//             return;
//         }

//         if (!landingPage) {
//             res.status(200).json({
//                 success: true,
//                 data: {
//                     hero: { heading: '', subheading: '', stats: [] },
//                     courses: [],
//                     faculty: [],
//                     results: [],
//                     faqs: [],
//                     footer: { phones: [], email: '', address: '', socialLinks: {} },
//                     gallery: []
//                 },
//                 organization
//             });
//             return;
//         }

//         if (landingPage.hero) {
//             landingPage.hero.heading = withoutSample(landingPage.hero.heading);
//             landingPage.hero.subheading = withoutSample(landingPage.hero.subheading);
//         }
//         if (landingPage.footer) {
//             landingPage.footer.copyrightText = withoutSample(landingPage.footer.copyrightText);
//         }

//         res.status(200).json({
//             success: true,
//             data: landingPage,
//             organization
//         });
//     } catch (error: any) {
//         console.error('Error fetching landing page:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Failed to fetch landing page content',
//             error: error.message
//         });
//     }
// };

// const updateLandingPage = async (req: AuthRequest, res: express.Response): Promise<void> => {
//     try {
//         await connectDB();
//         const { hero, courses, faculty, results, faqs, footer, facultyStats, gallery, seo } = req.body;

//         const updatedLandingPage = await LandingPage.findOneAndUpdate(
//             { organizationId: req.user?.organizationId },
//             {
//                 organizationId: req.user?.organizationId,
//                 hero,
//                 courses,
//                 faculty,
//                 facultyStats,
//                 results,
//                 faqs,
//                 footer,
//                 gallery,
//                 seo
//             },
//             { returnDocument: 'after', upsert: true, runValidators: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Landing page updated successfully',
//             data: updatedLandingPage
//         });
//     } catch (error: any) {
//         console.error('Error updating landing page:', error);
//         res.status(400).json({
//             success: false,
//             message: 'Failed to update landing page',
//             error: error.message
//         });
//     }
// };

// export default {
//     getLandingPage,
//     updateLandingPage
// };



import express from 'express';
import LandingPage from '../models/LandingPage';
import Organization from '../models/Organization';
import connectDB from '../config/db';
import { TenantRequest } from '../middlewares/resolveTenant';
import { AuthRequest } from '../middlewares/verifyAuth';
import { deleteFromCloudinary, resolveAssetPublicId, uploadBufferToCloudinary } from '../utils/cloudinary.services';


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
    const uploadedPublicIds: string[] = [];
    const publicIdsToDeleteAfterSave = new Set<string>();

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
        let nextHeroPublicId =
            heroInput?.imagePublicId ??
            resolveAssetPublicId(existing?.hero?.imagePublicId, existing?.hero?.image) ??
            undefined;

        if (heroFile) {
            const uploaded = await uploadBufferToCloudinary(
                heroFile.buffer,
                `landing-page/${orgId}/hero`
            );
            uploadedPublicIds.push(uploaded.publicId);

            const oldHeroId = resolveAssetPublicId(
                existing?.hero?.imagePublicId,
                existing?.hero?.image
            );
            if (oldHeroId && oldHeroId !== uploaded.publicId) {
                publicIdsToDeleteAfterSave.add(oldHeroId);
            }

            nextHeroImage = uploaded.url;
            nextHeroPublicId = uploaded.publicId;
        } else {
            const oldHeroId = resolveAssetPublicId(
                existing?.hero?.imagePublicId,
                existing?.hero?.image
            );
            const newHeroId = resolveAssetPublicId(nextHeroPublicId, nextHeroImage);
            if (oldHeroId && oldHeroId !== newHeroId) {
                publicIdsToDeleteAfterSave.add(oldHeroId);
            }
        }

        // Reconcile faculty & results (matched by _id)
        const reconcileEntityArray = (
            incoming: MediaItemInput[],
            previous: MediaItemInput[] = []
        ) => {
            const prevById = new Map(
                previous.filter((item) => item._id).map((item) => [String(item._id), item])
            );
            const keptIds = new Set<string>();

            const reconciled = incoming.map((item) => {
                const prev = item._id ? prevById.get(String(item._id)) : undefined;
                if (prev?._id) keptIds.add(String(prev._id));

                const prevPublicId = resolveAssetPublicId(prev?.imagePublicId, prev?.image);
                const nextPublicId = resolveAssetPublicId(item.imagePublicId, item.image);

                if (prevPublicId && prevPublicId !== nextPublicId) {
                    publicIdsToDeleteAfterSave.add(prevPublicId);
                }

                return {
                    ...item,
                    image: item.image ?? prev?.image ?? '',
                    imagePublicId: nextPublicId ?? undefined,
                };
            });

            for (const [id, prev] of prevById.entries()) {
                if (!keptIds.has(id)) {
                    const removedId = resolveAssetPublicId(prev.imagePublicId, prev.image);
                    if (removedId) publicIdsToDeleteAfterSave.add(removedId);
                }
            }

            return reconciled;
        };

        const faculty = reconcileEntityArray(facultyInput, existing?.faculty);
        const results = reconcileEntityArray(resultsInput, existing?.results);

        // Reconcile gallery (matched by publicId or url)
        const prevGallery: MediaItemInput[] = existing?.gallery || [];
        const prevGalleryKeys = new Set(
            prevGallery.map((g) => resolveAssetPublicId(g.publicId, g.url) || g.url)
        );
        const nextGallery = galleryInput.map((g) => ({
            url: g.url,
            publicId: resolveAssetPublicId(g.publicId, g.url) ?? undefined,
        }));
        const nextGalleryKeys = new Set(
            nextGallery.map((g) => g.publicId || g.url)
        );

        for (const key of prevGalleryKeys) {
            if (key && !nextGalleryKeys.has(key)) {
                const id = resolveAssetPublicId(key, key);
                if (id) publicIdsToDeleteAfterSave.add(id);
            }
        }

        const updatedLandingPage = await LandingPage.findOneAndUpdate(
            { organizationId: orgId },
            {
                organizationId: orgId,
                hero: {
                    ...heroInput,
                    image: nextHeroImage,
                    imagePublicId: nextHeroPublicId,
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

        // Delete removed/replaced Cloudinary assets only after DB commit succeeds
        await Promise.allSettled(
            Array.from(publicIdsToDeleteAfterSave).map((id) => deleteFromCloudinary(id))
        );

        res.status(200).json({
            success: true,
            message: 'Landing page updated successfully',
            data: updatedLandingPage,
        });
    } catch (error: any) {
        // Roll back newly uploaded assets from this failed request
        await Promise.allSettled(
            uploadedPublicIds.map((id) => deleteFromCloudinary(id))
        );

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

        const uploaded = await uploadBufferToCloudinary(
            req.file.buffer,
            `landing-page/${orgId}/${section}`
        );

        const oldPublicId = resolveAssetPublicId(req.body.previousPublicId, req.body.previousUrl);
        if (oldPublicId && oldPublicId !== uploaded.publicId) {
            await deleteFromCloudinary(oldPublicId).catch((err) =>
                console.error('Failed to delete previous Cloudinary asset:', err)
            );
        }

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

        const publicId = resolveAssetPublicId(req.body.publicId, req.body.url);
        if (!publicId) {
            res.status(400).json({ success: false, message: 'publicId or url is required' });
            return;
        }

        await deleteFromCloudinary(publicId);

        if (req.body.removeFromGallery) {
            await LandingPage.updateOne(
                { organizationId: orgId },
                { $pull: { gallery: { $or: [{ publicId }, { url: req.body.url }] } } }
            );
        }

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