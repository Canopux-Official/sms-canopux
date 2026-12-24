/**
 * Copies images from one provider to another and updates the database.
 * Old files are NOT deleted.
 *
 *   npx ts-node src/scripts/migrateImages.ts --from cloudinary --to s3           (dry run)
 *   npx ts-node src/scripts/migrateImages.ts --from cloudinary --to s3 --apply   (really do it)
 */
import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import mongoose from 'mongoose';
import connectDB from '../config/db';
import Organization from '../models/Organization';
import Student from '../models/Student';
import LandingPage from '../models/LandingPage';
import { getProvider, StoredImage } from '../services/storage';

const arg = (name: string) => {
    const at = process.argv.indexOf(`--${name}`);
    return at > -1 ? process.argv[at + 1] : undefined;
};

const run = async () => {
    const fromName = arg('from');
    const toName = arg('to');
    if (!fromName || !toName || fromName === toName) {
        throw new Error('Usage: --from <provider> --to <provider> [--apply]');
    }
    const from = getProvider(fromName);
    const to = getProvider(toName);
    const apply = process.argv.includes('--apply');
    const logFile = `image-migration-${Date.now()}.log`;

    const copies = new Map<string, StoredImage>(); // one image used in two places is copied once
    let moved = 0;
    let failed = 0;

    const move = async (
        url: string | null | undefined,
        folder: string,
        save: (image: StoredImage) => Promise<unknown>
    ) => {
        if (!url || !from.publicIdFromUrl(url)) return;
        if (!apply) {
            console.log('would move', url);
            moved++;
            return;
        }
        try {
            let copy = copies.get(url);
            if (!copy) {
                const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
                if (!response.ok) throw new Error(`download failed with status ${response.status}`);
                const mimetype = response.headers.get('content-type') || 'image/jpeg';
                copy = await to.upload(Buffer.from(await response.arrayBuffer()), folder, mimetype);
                copies.set(url, copy);
            }
            await save(copy);
            fs.appendFileSync(logFile, `${url} -> ${copy.url}\n`);
            moved++;
        } catch (error: any) {
            failed++;
            console.error('FAILED', url, error.message);
        }
    };

    await connectDB();

    // Students first, so a student photo reused on the landing page stays in the students folder
    for await (const s of Student.find().select('organizationId profilePhoto').lean().cursor()) {
        const old = s.profilePhoto;
        await move(old, `students/${s.organizationId}/profiles`, (image) =>
            Student.updateOne(
                { _id: s._id, profilePhoto: old },
                { $set: { profilePhoto: image.url, profilePhotoPublicId: image.publicId } }
            )
        );
    }

    for await (const page of LandingPage.find().lean<any>().cursor()) {
        const base = `landing-page/${page.organizationId}`;

        const hero = page.hero?.image;
        await move(hero, `${base}/hero`, (image) =>
            LandingPage.updateOne(
                { _id: page._id, 'hero.image': hero },
                { $set: { 'hero.image': image.url, 'hero.imagePublicId': image.publicId } }
            )
        );

        for (const section of ['faculty', 'results']) {
            for (const item of page[section] || []) {
                const old = item.image;
                await move(old, `${base}/${section}`, (image) =>
                    LandingPage.updateOne(
                        { _id: page._id, [section]: { $elemMatch: { _id: item._id, image: old } } },
                        { $set: { [`${section}.$.image`]: image.url, [`${section}.$.imagePublicId`]: image.publicId } }
                    )
                );
            }
        }

        for (const item of page.gallery || []) {
            const old = item.url;
            await move(old, `${base}/gallery`, (image) =>
                LandingPage.updateOne(
                    { _id: page._id, 'gallery.url': old },
                    { $set: { 'gallery.$.url': image.url, 'gallery.$.publicId': image.publicId } }
                )
            );
        }
    }

    for await (const org of Organization.find().select('branding').lean().cursor()) {
        for (const target of ['logo', 'favicon'] as const) {
            const old = org.branding?.[`${target}Url`];
            await move(old, `branding/${org._id}/${target}`, (image) =>
                Organization.updateOne(
                    { _id: org._id, [`branding.${target}Url`]: old },
                    { $set: { [`branding.${target}Url`]: image.url, [`branding.${target}PublicId`]: image.publicId } }
                )
            );
        }
    }

    console.log(apply
        ? `Done. Moved: ${moved}, failed: ${failed}. Log: ${logFile}`
        : `Dry run. ${moved} image references would move. Add --apply to do it.`);
    if (failed) process.exitCode = 1;
};

run()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());