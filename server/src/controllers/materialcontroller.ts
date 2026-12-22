import { Response } from 'express';
import { AuthRequest } from '../middlewares/verifyAuth';
import Material from '../models/Material';
import Stream from '../models/Stream';
import TargetExam from '../models/TargetExam';
import Subject from '../models/Subject';
import mongoose from 'mongoose';
import { FOREIGN_REF_MESSAGE, ownsRefs } from '../utils/ownRefs';
import { escapeRegex } from '../utils/parseInput';
import { FAIR_USE, fairUseBlock } from '../utils/fairUse';


const buildPath = async (parentId: string | null): Promise<Array<{ id: string, heading: string }>> => {
    if (!parentId) return [];

    const parent = await Material.findById(parentId).populate('subject');
    if (!parent) return [];

    const parentHeading = parent.subject ? (parent.subject as any).name : parent.heading;

    return [
        ...parent.path || [],
        { id: parent._id.toString(), heading: parentHeading }
    ];
};

const existingIds = async (model: mongoose.Model<any>, ids: any[]): Promise<Set<string>> => {
    if (ids.length === 0) return new Set();
    const docs = await model.find({ _id: { $in: ids } }).select('_id').lean();
    return new Set(docs.map((d: any) => String(d._id)));
};

const refreshActive = async (materials: any[], organizationId: any): Promise<Map<string, boolean>> => {
    const idOf = (ref: any) => (ref ? String(ref._id ?? ref) : '');
    const roots = materials.filter((m) => !m.parentId);
    const children = materials.filter((m) => m.parentId);
    const [streams, exams, subjects] = await Promise.all([
        existingIds(Stream, roots.map((m) => idOf(m.stream)).filter(Boolean)),
        existingIds(TargetExam, roots.map((m) => idOf(m.targetExam)).filter(Boolean)),
        existingIds(Subject, children.map((m) => idOf(m.subject)).filter(Boolean)),
    ]);
    const found = (ref: any, ids: Set<string>) => !ref || ids.has(idOf(ref));

    const active = new Map<string, boolean>(materials.map((m) => [
        String(m._id),
        m.parentId ? found(m.subject, subjects) : found(m.stream, streams) && found(m.targetExam, exams),
    ]));

    const changedTo = (value: boolean) =>
        materials.filter((m) => m.isActive !== value && active.get(String(m._id)) === value).map((m) => m._id);
    const turnedOn = changedTo(true);
    const turnedOff = changedTo(false);

    if (turnedOn.length > 0) {
        await Material.updateMany({ _id: { $in: turnedOn }, organizationId }, { $set: { isActive: true, inactiveSince: null } });
    }
    if (turnedOff.length > 0) {
        await Material.updateMany(
            { organizationId, isActive: true, $or: [{ _id: { $in: turnedOff } }, { 'path.id': { $in: turnedOff.map(String) } }] },
            { $set: { isActive: false, inactiveSince: new Date() } }
        );
    }
    return active;
};

const cleanupInactiveMaterials = async (organizationId?: string): Promise<void> => {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const old = await Material.find({
        isActive: false,
        inactiveSince: { $lte: threeMonthsAgo },
        ...(organizationId ? { organizationId } : {})
    }).select('organizationId').lean();

    for (const material of old) {
        await Material.deleteMany({
            organizationId: material.organizationId,
            $or: [{ _id: material._id }, { 'path.id': String(material._id) }]
        });
    }
};

const isValidObjectId = (id: any) => mongoose.Types.ObjectId.isValid(id);

const createClassId = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const { className, targetExam, stream } = req.body;

        const validStream = isValidObjectId(stream) ? stream : null;

        if (!await ownsRefs(organizationId, { streams: validStream, targetExams: targetExam })) {
            return res.status(400).json({ message: FOREIGN_REF_MESSAGE, success: false });
        }

        const findExisting = await Material.findOne({
            classType: className,
            targetExam: targetExam,
            stream: validStream,
            organizationId
        });

        if (findExisting) {
            return res.status(200).json({
                message: 'Class Already Exists',
                success: false,
                data: findExisting
            });
        }

        const classLimit = await fairUseBlock(Material, organizationId, FAIR_USE.materials, 'folders and files');
        if (classLimit) return res.status(403).json({ success: false, message: classLimit });

        const newClass = new Material({
            classType: className,
            targetExam: targetExam,
            stream: validStream,
            parentId: null,
            heading: `Class ${className}`,
            path: [],
            isActive: true,
            organizationId
        });
        const savedClass = await newClass.save();


        return res.status(201).json({
            message: 'Class Created Successfully',
            success: true,
            data: savedClass
        });
    } catch (error) {
        console.error("Error in createClassId:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
}

const createSubFolder = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const parentId = req.params.id;
        const parent = await Material.findOne({ _id: parentId, organizationId });

        if (!parent) {
            return res.status(404).json({
                message: 'Parent folder not found',
                success: false
            });
        }

        if (!parent.isActive) {
            return res.status(400).json({
                message: 'Cannot create subfolder under inactive parent',
                success: false
            });
        }

        const { heading, description, fileDetails, referenceDetails, tags, lastDate, type, fileId, subject } = req.body;

        if (!parentId) {
            return res.status(400).json({
                message: 'Parent ID is required',
                success: false
            });
        }

        if (!await ownsRefs(organizationId, { subjects: subject })) {
            return res.status(400).json({ message: FOREIGN_REF_MESSAGE, success: false });
        }

        const fullPath = await buildPath(parentId as any);

        const itemLimit = await fairUseBlock(Material, organizationId, FAIR_USE.materials, 'folders and files');
        if (itemLimit) return res.status(403).json({ success: false, message: itemLimit });

        const newSubMaterial = new Material({
            heading: heading || null,
            subject: subject || null,
            classType: parent.classType,
            stream: parent.stream,
            targetExam: parent.targetExam,
            description,
            fileDetails,
            referenceDetails,
            tags,
            lastDate,
            parentId,
            type,
            fileId,
            path: fullPath,
            isActive: true,
            organizationId
        });

        const savedSubMaterial = await newSubMaterial.save();

        const populatedMaterial = await Material.findById(savedSubMaterial._id).populate('subject', 'name');

        const displayHeading = populatedMaterial?.subject
            ? (populatedMaterial.subject as any).name
            : savedSubMaterial.heading;

        return res.status(201).json({
            message: 'Sub Folder Created Successfully',
            success: true,
            data: populatedMaterial,
            breadcrumb: [...fullPath.map(p => p.heading), displayHeading].join(' -> ')
        });

    } catch (error) {
        console.error("Error in createSubFolder:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
}

const findByParentId = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const parentId = req.params.id;
        if (!parentId) {
            return res.status(400).json({
                message: 'Parent ID is required',
                success: false
            });
        }

        const materials = await Material.find({ parentId: parentId, organizationId }).populate('subject', 'name');

        const active = await refreshActive(materials, organizationId);
        const updatedMaterials = materials.filter((m) => active.get(String(m._id)));

        return res.status(200).json({
            message: 'Materials fetched successfully',
            success: true,
            data: updatedMaterials
        });
    } catch (error) {
        console.error("Error in findByParentId:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
}

const deleteSubFolder = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const id = req.params.id;
        if (!id) {
            return res.status(400).json({
                message: 'ID is required',
                success: false
            });
        }

        const folder = await Material.findOne({ _id: id, organizationId });
        if (!folder) {
            return res.status(404).json({
                message: 'Sub Folder not found',
                success: false
            });
        }

        const childFolders = await Material.find({ parentId: id, type: 'folder', organizationId });

        if (childFolders.length > 0) {
            return res.status(400).json({
                message: 'Please delete all subfolders before deleting this folder.',
                success: false
            });
        }

        await Material.deleteMany({ parentId: id, type: 'file', organizationId });
        await Material.findByIdAndDelete(id);

        return res.status(200).json({
            message: 'Folder and Files Deleted Successfully',
            success: true
        });
    } catch (error) {
        console.error("Error in deleteSubFolder:", error);
        return res.status(500).json({ message: 'Server Error', success: false });
    }
};


const updateSubFolder = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const id = req.params.id;

        if (!id) {
            return res.status(400).json({
                message: 'ID is required',
                success: false
            });
        }

        const folder = await Material.findOne({ _id: id, organizationId }).populate('subject', 'name');
        if (!folder) {
            return res.status(404).json({
                message: 'Sub Folder not found',
                success: false
            });
        }

        const { heading, description, fileDetails, referenceDetails, tags, lastDate, type, targetExam, stream, classType, subject } = req.body;

        if (!await ownsRefs(organizationId, { streams: stream, targetExams: targetExam, subjects: subject })) {
            return res.status(400).json({ message: FOREIGN_REF_MESSAGE, success: false });
        }

        const isRootFolder = !folder.parentId;

        const oldHeading = folder.subject ? (folder.subject as any).name : folder.heading;

        if (isRootFolder) {
            if (classType && classType !== folder.classType) {
                folder.heading = `Class ${classType}`;
            }
        } else {
            folder.subject = subject !== undefined ? subject : folder.subject;
            folder.heading = heading !== undefined ? heading : folder.heading;

            if (!folder.subject && !folder.heading) {
                return res.status(400).json({
                    message: 'Either subject or heading is required',
                    success: false
                });
            }
        }

        folder.description = description !== undefined ? description : folder.description;
        folder.fileDetails = fileDetails !== undefined ? fileDetails : folder.fileDetails;
        folder.referenceDetails = referenceDetails !== undefined ? referenceDetails : folder.referenceDetails;
        folder.tags = tags !== undefined ? tags : folder.tags;
        folder.lastDate = lastDate !== undefined ? lastDate : folder.lastDate;
        folder.type = type !== undefined ? type : folder.type;

        if (isRootFolder) {
            folder.targetExam = targetExam !== undefined ? targetExam : folder.targetExam;
            folder.stream = stream !== undefined ? stream : folder.stream;
            folder.classType = classType !== undefined ? classType : folder.classType;
        }

        const updatedFolder = await folder.save();

        if (isRootFolder) {
            await Material.updateMany(
                { organizationId, 'path.id': String(id) },
                { $set: { classType: folder.classType, targetExam: folder.targetExam, stream: folder.stream } },
                { timestamps: false }
            );
        }

        await refreshActive([updatedFolder], organizationId);

        const populatedFolder = await Material.findById(updatedFolder._id).populate('subject', 'name');

        const newHeading = populatedFolder?.subject
            ? (populatedFolder.subject as any).name
            : updatedFolder.heading;

        const headingChanged = oldHeading !== newHeading;
        if (headingChanged) {
            await Material.updateMany(
                { organizationId, 'path.id': String(id) },
                { $set: { 'path.$.heading': newHeading } }
            );
        }

        return res.status(200).json({
            message: isRootFolder ? 'Class Updated Successfully' : 'Sub Folder Updated Successfully',
            success: true,
            data: populatedFolder,
            breadcrumb: isRootFolder
                ? newHeading
                : [...(populatedFolder?.path || []).map(p => p.heading), newHeading].join(' -> '),
            pathsUpdated: headingChanged,
            isRootFolder
        });

    } catch (error) {
        console.error("Error in updateSubFolder:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
};

const getAllClasses = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const classes = await Material.find({ parentId: null, organizationId }).sort({ createdAt: -1 });

        await refreshActive(classes, organizationId);

        const activeClasses = await Material.find({
            parentId: null,
            isActive: true,
            organizationId
        })
            .populate('stream', 'name')
            .populate('targetExam', 'name')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: 'Classes fetched successfully',
            success: true,
            data: activeClasses
        });
    } catch (error) {
        console.error("Error in getAllClasses:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
}

const getAllFiles = async (req: AuthRequest, res: Response) => {
    try {
        const { search } = req.query;

        let query: any = {
            fileDetails: { $exists: true, $ne: [] },
            isActive: true,
            organizationId: req.user?.organizationId
        };

        if (search && typeof search === 'string') {
            const term = escapeRegex(search.slice(0, 100));
            query.$or = [
                { heading: { $regex: term, $options: 'i' } },
                { 'fileDetails.fileName': { $regex: term, $options: 'i' } },
                { tags: { $regex: term, $options: 'i' } }
            ];
        }

        const materials = await Material.find(query)
            .select('fileDetails heading type path _id subject')
            .populate('subject', 'name');

        const uniqueFilesMap = new Map<string, {
            fileName: string;
            uploadLink: string;
            fileId?: string;
            parentHeading: string;
            parentId: string;
            breadcrumb: string;
            fullPath: Array<{ id: string, heading: string }>;
        }>();

        materials.forEach(material => {
            if (material.fileDetails && Array.isArray(material.fileDetails)) {
                material.fileDetails.forEach((file: any) => {
                    if (file.fileName && file.uploadLink) {
                        if (!uniqueFilesMap.has(file.uploadLink)) {
                            const displayHeading = (material as any).subject
                                ? (material as any).subject.name
                                : material.heading;

                            const breadcrumbParts = [
                                ...(material.path || []).map(p => p.heading),
                                displayHeading
                            ];

                            uniqueFilesMap.set(file.uploadLink, {
                                fileName: file.fileName,
                                uploadLink: file.uploadLink,
                                fileId: file.fileId || undefined,
                                parentHeading: displayHeading,
                                parentId: material._id.toString(),
                                breadcrumb: breadcrumbParts.join(' -> '),
                                fullPath: [
                                    ...(material.path || []),
                                    { id: material._id.toString(), heading: displayHeading }
                                ]
                            });
                        }
                    }
                });
            }
        });

        const allFiles = Array.from(uniqueFilesMap.values());

        return res.status(200).json({
            message: 'Files fetched successfully',
            success: true,
            count: allFiles.length,
            data: allFiles
        });

    } catch (error) {
        console.error("Error in getAllFiles:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
};

const triggerCleanup = async (req: AuthRequest, res: Response) => {
    try {
        await cleanupInactiveMaterials(req.user?.organizationId);
        return res.status(200).json({
            message: 'Cleanup completed successfully',
            success: true
        });
    } catch (error) {
        console.error("Error in triggerCleanup:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
};

export default {
    createClassId,
    createSubFolder,
    findByParentId,
    deleteSubFolder,
    updateSubFolder,
    getAllClasses,
    getAllFiles,
    triggerCleanup,
    cleanupInactiveMaterials
};
