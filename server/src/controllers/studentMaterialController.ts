import { Response } from 'express'
import { AuthRequest } from '../middlewares/verifyAuth';
import Student from '../models/Student';
import Material from '../models/Material';
import { pageParams } from '../utils/parseInput';


const showClass = async (req: AuthRequest, res: Response) => {
    try {
        const organizationId = req.user?.organizationId;
        const studentId = req.user?.id;

        const student = await Student.findOne({ _id: studentId, organizationId })
            .populate('targetExams', 'name _id')
            .populate('stream', 'name _id');

        if (!student) {
            return res.status(404).json({
                message: "Student with the given id is not present",
                success: false
            });
        }

        if (!student.isActive) {
            return res.status(403).json({
                message: "Student is not active",
                success: false
            });
        }

        const targetExams = student.targetExams;
        const stream = student.stream;
        const className = student.currentClass;

        const allClasses = [];

        for (const exam of targetExams) {
            const query: any = {
                targetExam: exam._id,
                classType: className,
                isActive: true,
                parentId: null,
                organizationId
            };

            if (stream) {
                query.stream = stream._id;
            }

            const classesMaterial = await Material.findOne(query)
                .populate('targetExam', 'name _id')
                .populate('stream', 'name _id');

            if (classesMaterial) {
                allClasses.push(classesMaterial);
            }
        }

        return res.status(200).json({
            message: "Fetched Successfully",
            success: true,
            data: allClasses,
            studentInfo: {
                targetExams: targetExams,
                stream: stream,
                currentClass: className
            }
        });

    } catch (error) {
        console.error("Error in showClass:", error);
        res.status(500).json({
            message: 'Server Error',
            success: false
        });
    }
}


const findByParentId = async (req: AuthRequest, res: Response) => {
    try {
        const parentId = req.params.id;
        if (!parentId) {
            return res.status(400).json({ message: 'Parent ID is required', success: false });
        }

        const organizationId = req.user?.organizationId;
        const [student, parent] = await Promise.all([
            Student.findOne({ _id: req.user?.id, organizationId }).select('currentClass stream targetExams').lean(),
            Material.findOne({ _id: parentId, organizationId }).select('path').lean(),
        ]);
        const allowed = student && parent && await Material.exists({
            _id: parent.path?.[0]?.id ?? parent._id,
            organizationId,
            isActive: true,
            classType: student.currentClass as any,
            targetExam: { $in: student.targetExams },
            ...(student.stream ? { stream: student.stream } : {}),
        });
        if (!allowed) return res.status(404).json({ message: 'Folder not found', success: false });

        const materials = await Material.find({
            parentId: parentId,
            isActive: true,
            organizationId
        }).populate('subject', 'name');

        return res.status(200).json({
            message: 'Materials fetched successfully',
            success: true,
            data: materials
        });
    } catch (error) {
        console.error("Error in findByParentId:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
}


const getRecentMaterials = async (req: AuthRequest, res: Response) => {
    try {
        const { limit = 10 } = req.query;
        const userId = req.user?.id;
        const organizationId = req.user?.organizationId;

        if (!userId) {
            return res.status(401).json({
                message: 'Unauthorized - User not authenticated',
                success: false
            });
        }

        const student = await Student.findOne({ _id: userId, organizationId })
            .select('currentClass stream targetExams');


        if (!student) {
            return res.status(404).json({
                message: 'Student not found',
                success: false
            });
        }

        const { currentClass, stream, targetExams } = student;

        if (!currentClass || !targetExams || targetExams.length === 0) {
            return res.status(400).json({
                message: 'Student profile incomplete. Please update class and target exams.',
                success: false
            });
        }

        const query: any = {
            classType: currentClass,
            targetExam: { $in: targetExams },
            type: 'file',
            fileDetails: { $exists: true, $ne: [] },
            isActive: true,
            organizationId
        };

        if (stream) {
            query.stream = stream;
        }

        const materials = await Material.find(query)
            .sort({ updatedAt: -1 })
            .limit(pageParams(1, limit).limitNum)
            .select('heading description fileDetails path updatedAt createdAt tags targetExam subject')
            .populate('targetExam', 'name')
            .populate('subject', 'name');

        const recentMaterials = materials.map(material => {
            const displayHeading = (material as any).subject
                ? (material as any).subject.name
                : material.heading;

            const breadcrumbParts = [
                ...(material.path || []).map(p => p.heading),
                displayHeading
            ];

            const subject = material.path && material.path.length > 0
                ? material.path[1]?.heading || 'General'
                : 'General';

            const now = new Date();
            const updatedDate = new Date(material.updatedAt);
            const createdDate = new Date(material.createdAt);
            const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
            const diffDays = Math.round((startOfDay(now) - startOfDay(updatedDate)) / (1000 * 60 * 60 * 24));

            let timeLabel = '';
            const wasJustCreated = Math.abs(createdDate.getTime() - updatedDate.getTime()) < 60000;

            if (diffDays === 0) {
                timeLabel = wasJustCreated ? 'Added Today' : 'Updated Today';
            } else if (diffDays === 1) {
                timeLabel = wasJustCreated ? 'Added Yesterday' : 'Updated Yesterday';
            } else {
                timeLabel = wasJustCreated
                    ? `Added ${diffDays} days ago`
                    : `Updated ${diffDays} days ago`;
            }

            return {
                _id: material._id,
                heading: displayHeading,
                description: material.description,
                subject,
                breadcrumb: breadcrumbParts.join(' → '),
                path: material.path,
                fullPath: [
                    ...(material.path || []),
                    { id: material._id.toString(), heading: displayHeading }
                ],
                fileCount: material.fileDetails?.length || 0,
                fileDetails: material.fileDetails,
                tags: material.tags,
                targetExam: (material.targetExam as any)?.name || 'N/A',
                updatedAt: material.updatedAt,
                createdAt: material.createdAt,
                timeLabel,
                wasRecentlyUpdated: !wasJustCreated
            };
        });

        return res.status(200).json({
            message: 'Recent materials fetched successfully',
            success: true,
            count: recentMaterials.length,
            data: recentMaterials
        });

    } catch (error) {
        console.error("Error in getRecentMaterials:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
};

const getMaterialStats = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const organizationId = req.user?.organizationId;

        if (!userId) {
            return res.status(401).json({
                message: 'Unauthorized - User not authenticated',
                success: false
            });
        }

        const student = await Student.findOne({ _id: userId, organizationId })
            .select('currentClass stream targetExams');

        if (!student) {
            return res.status(404).json({
                message: 'Student not found',
                success: false
            });
        }

        const { currentClass, stream, targetExams } = student;

        if (!currentClass || !targetExams || targetExams.length === 0) {
            return res.status(400).json({
                message: 'Student profile incomplete',
                success: false
            });
        }

        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const baseQuery: any = {
            classType: currentClass,
            targetExam: { $in: targetExams },
            type: 'file',
            fileDetails: { $exists: true, $ne: [] },
            isActive: true,
            organizationId
        };

        if (stream) {
            baseQuery.stream = stream;
        }

        const [todayCount, weekCount, totalCount] = await Promise.all([
            Material.countDocuments({
                ...baseQuery,
                updatedAt: { $gte: oneDayAgo }
            }),
            Material.countDocuments({
                ...baseQuery,
                updatedAt: { $gte: oneWeekAgo }
            }),
            Material.countDocuments(baseQuery)
        ]);

        return res.status(200).json({
            message: 'Material stats fetched successfully',
            success: true,
            data: {
                today: todayCount,
                thisWeek: weekCount,
                total: totalCount
            }
        });

    } catch (error) {
        console.error("Error in getMaterialStats:", error);
        res.status(500).json({ message: 'Server Error', success: false });
    }
};


export default { showClass, findByParentId, getMaterialStats, getRecentMaterials };
