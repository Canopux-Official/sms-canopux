import { Response } from 'express';
import { AuthRequest } from '../middlewares/verifyAuth';
import Notice from '../models/Notice';
import Student from '../models/Student';
import { FOREIGN_REF_MESSAGE, ownsRefs } from '../utils/ownRefs';
import { FAIR_USE, fairUseBlock } from '../utils/fairUse';

const createNotice = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { heading, description, imageLink, tag, classType, streams, targetExams, isForAll } = req.body;

        if (!await ownsRefs(req.user?.organizationId, { streams, targetExams })) {
            res.status(400).json({ success: false, message: FOREIGN_REF_MESSAGE });
            return;
        }

        const noticeData = {
            heading,
            description,
            imageLink,
            tag,
            classType: isForAll ? '' : classType || '',
            streams: isForAll ? [] : (Array.isArray(streams) ? streams.filter(s => s) : []),
            targetExams: isForAll ? [] : (Array.isArray(targetExams) ? targetExams.filter(e => e) : []),
            isForAll,
            organizationId: req.user?.organizationId
        };

        const noticeLimit = await fairUseBlock(Notice, req.user?.organizationId, FAIR_USE.notices, 'notices');
        if (noticeLimit) {
            res.status(403).json({ success: false, message: noticeLimit });
            return;
        }

        const notice = await Notice.create(noticeData);

        await notice.populate('streams');
        await notice.populate('targetExams');

        res.status(201).json({
            success: true,
            message: 'Notice created successfully',
            data: notice
        });
    } catch (error: any) {
        console.error('Error creating notice:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to create notice',
            error: error.message
        });
    }
};

const editNotice = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { heading, description, imageLink, tag, classType, streams, targetExams, isForAll } = req.body;

        if (!await ownsRefs(req.user?.organizationId, { streams, targetExams })) {
            res.status(400).json({ success: false, message: FOREIGN_REF_MESSAGE });
            return;
        }

        const notice = await Notice.findOne({ _id: id, organizationId: req.user?.organizationId });

        if (!notice) {
            res.status(404).json({
                success: false,
                message: 'Notice not found'
            });
            return;
        }

        notice.heading = heading ?? notice.heading;
        notice.description = description ?? notice.description;
        notice.imageLink = imageLink ?? notice.imageLink;
        notice.tag = tag ?? notice.tag;
        notice.isForAll = isForAll ?? notice.isForAll;

        if (notice.isForAll) {
            notice.classType = '';
            notice.streams = [];
            notice.targetExams = [];
        } else {
            notice.classType = classType !== undefined ? classType : notice.classType;
            notice.streams = streams !== undefined ? (Array.isArray(streams) ? streams.filter(s => s) : []) : notice.streams;
            notice.targetExams = targetExams !== undefined ? (Array.isArray(targetExams) ? targetExams.filter(e => e) : []) : notice.targetExams;
        }

        await notice.save();

        await notice.populate('streams');
        await notice.populate('targetExams');

        res.status(200).json({
            success: true,
            message: 'Notice updated successfully',
            data: notice
        });
    } catch (error: any) {
        console.error('Error updating notice:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to update notice',
            error: error.message
        });
    }
};

const deleteNotice = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const notice = await Notice.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });

        if (!notice) {
            res.status(404).json({
                success: false,
                message: 'Notice not found'
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Notice deleted successfully'
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: 'Failed to delete notice',
            error: error.message
        });
    }
};

const getAllNoticesAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const notices = await Notice.find({ organizationId: req.user?.organizationId })
            .populate('streams')
            .populate('targetExams')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: notices
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: 'Failed to fetch notices',
            error: error.message
        });
    }
};

const noticesFor = (student: any, organizationId: unknown): any => ({
    organizationId,
    $or: [
        { isForAll: true },
        {
            classType: student.currentClass,
            targetExams: { $in: student.targetExams },
            $or: [{ streams: { $size: 0 } }, { streams: student.stream ?? null }]
        }
    ]
});

const getNoticesForStudent = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized'
            });
            return;
        }

        const student = await Student.findOne({ _id: userId, organizationId: req.user?.organizationId }).select('currentClass stream targetExams');

        if (!student) {
            res.status(404).json({
                success: false,
                message: 'Student not found'
            });
            return;
        }

        const notices = await Notice.find(noticesFor(student, req.user?.organizationId))
            .populate('streams')
            .populate('targetExams')
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            data: notices,
            count: notices.length
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: 'Failed to fetch notices',
            error: error.message
        });
    }
};


const getNoticeById = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const organizationId = req.user?.organizationId;

        const student = req.user?.role === 'student'
            ? await Student.findOne({ _id: req.user.id, organizationId }).select('currentClass stream targetExams').lean()
            : null;

        const notice = await Notice.findOne({ ...(student ? noticesFor(student, organizationId) : { organizationId }), _id: id })
            .populate('streams')
            .populate('targetExams');

        if (!notice) {
            res.status(404).json({
                success: false,
                message: 'Notice not found'
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: notice
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: 'Failed to fetch notice',
            error: error.message
        });
    }
};

export default {
    createNotice, editNotice, deleteNotice, getAllNoticesAdmin, getNoticeById, getNoticesForStudent
};
