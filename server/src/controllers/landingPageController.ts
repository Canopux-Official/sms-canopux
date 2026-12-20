import express from 'express';
import LandingPage from '../models/LandingPage';
import connectDB from '../config/db';
import { TenantRequest } from '../middlewares/resolveTenant';
import { AuthRequest } from '../middlewares/verifyAuth';
import Organization from '../models/Organization';

const SAMPLE_TEXT = /Example Coaching Center|^Transform Your Academic Excellence$/;
const withoutSample = (text?: string | null) => (text && SAMPLE_TEXT.test(text) ? '' : text || '');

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
                    gallery: []
                },
                organization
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

        res.status(200).json({
            success: true,
            data: landingPage,
            organization
        });
    } catch (error: any) {
        console.error('Error fetching landing page:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch landing page content',
            error: error.message
        });
    }
};

const updateLandingPage = async (req: AuthRequest, res: express.Response): Promise<void> => {
    try {
        await connectDB();
        const { hero, courses, faculty, results, faqs, footer, facultyStats, gallery, seo } = req.body;

        const updatedLandingPage = await LandingPage.findOneAndUpdate(
            { organizationId: req.user?.organizationId },
            {
                organizationId: req.user?.organizationId,
                hero,
                courses,
                faculty,
                facultyStats,
                results,
                faqs,
                footer,
                gallery,
                seo
            },
            { returnDocument: 'after', upsert: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            message: 'Landing page updated successfully',
            data: updatedLandingPage
        });
    } catch (error: any) {
        console.error('Error updating landing page:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to update landing page',
            error: error.message
        });
    }
};

export default {
    getLandingPage,
    updateLandingPage
};
