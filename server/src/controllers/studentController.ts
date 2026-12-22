// import { Response } from 'express';
// import bcrypt from 'bcryptjs';
// import { AuthRequest } from '../middlewares/verifyAuth';
// import Attendance from '../models/Attendance';
// import Counter from '../models/Counter';
// import FeePayment from '../models/FeePayment';
// import Organization from '../models/Organization';
// import Result from '../models/Result';
// import Stream from '../models/Stream';
// import Student from '../models/Student';
// import StudentFee from '../models/StudentFee';
// import Subject from '../models/Subject';
// import TargetExam from '../models/TargetExam';
// import { FOREIGN_REF_MESSAGE, ownsRefs } from '../utils/ownRefs';
// import { BUSY_MESSAGE, BusyError, withLock } from '../utils/lock';
// import { hit } from '../utils/loginLimit';
// import { escapeRegex, pageParams } from '../utils/parseInput';
// import { endSessions, readRefreshToken } from '../utils/sessions';
// import { getFreeStudentPlaces, STUDENT_LIMIT_MESSAGE } from '../utils/studentLimit';

// const MAX_STUDENTS_PER_IMPORT = 2000;
// const SAVE_TOGETHER = 20;
// const MIN_PASSWORD_LENGTH = 6;
// const MAX_PASSWORD_TRIES = 10;

// const studentPlaces = (organizationId: unknown) => `students:${organizationId}`;

// const sendBusy = (res: Response) => res.status(409).json({ success: false, message: BUSY_MESSAGE });

// const hashPassword = (password: string) => bcrypt.hash(password, 10);

// const toNames = (input: unknown): string[] =>
//     (Array.isArray(input) ? input : String(input ?? '').split(/[|,]/)).map((n) => String(n).trim()).filter(Boolean);

// const getSubjectIds = async (input: unknown, organizationId?: string) =>
//     (await Subject.find({ name: { $in: toNames(input) }, organizationId }).select('_id').lean()).map((s) => s._id);

// const getStreamId = async (streamName: string, organizationId?: string) => {
//     if (!streamName || streamName.toUpperCase() === 'N/A') return null;
//     const streamDoc = await Stream.findOne({ name: streamName, organizationId }).select('_id').lean();
//     return streamDoc ? streamDoc._id : null;
// };

// const getTargetExamIds = async (input: unknown, organizationId?: string) =>
//     (await TargetExam.find({ name: { $in: toNames(input) }, organizationId }).select('_id').lean()).map((e) => e._id);

// const reserveEnrollmentNumbers = async (organizationId: string, count: number): Promise<string[]> => {
//     const org = await Organization.findById(organizationId).select('slug').lean();
//     const prefix = org?.slug ? org.slug.substring(0, 3).toUpperCase() : 'STU';
//     const counter = await Counter.findByIdAndUpdate(
//         `enrollmentNumber_${organizationId}`,
//         { $inc: { sequence_value: count } },
//         { returnDocument: 'after', upsert: true }
//     );
//     const first = counter.sequence_value - count + 1;
//     return Array.from({ length: count }, (_, i) => `${prefix}${String(first + i).padStart(7, '0')}`);
// };

// export const getAllStudents = async (req: AuthRequest, res: Response) => {
//     try {
//         const { page, limit, search, currentClass, stream, targetExams, isActive } = req.query;

//         const filterQuery: any = { organizationId: req.user?.organizationId };

//         if (search) {
//             const term = escapeRegex(String(search).slice(0, 100));
//             filterQuery.$or = [
//                 { name: { $regex: term, $options: 'i' } },
//                 { enrollmentNumber: { $regex: term, $options: 'i' } },
//                 { phoneNumber: { $regex: term, $options: 'i' } },
//                 { email: { $regex: term, $options: 'i' } }
//             ];
//         }

//         if (currentClass) {
//             filterQuery.currentClass = String(currentClass);
//         }

//         if (stream) {
//             const streamId = await getStreamId(String(stream), req.user?.organizationId);
//             if (streamId) {
//                 filterQuery.stream = streamId;
//             }
//         }

//         if (targetExams) {
//             const targetExamIds = await getTargetExamIds(targetExams, req.user?.organizationId);
//             if (targetExamIds.length > 0) {
//                 filterQuery.targetExams = { $in: targetExamIds };
//             }
//         }

//         if (isActive !== undefined && isActive !== '') {
//             filterQuery.isActive = isActive === 'true';
//         }

//         let query = Student.find(filterQuery)
//             .populate({
//                 path: 'enrolledSubjects',
//                 model: Subject,
//                 select: 'name stream'
//             })
//             .populate('stream', 'name')
//             .populate('targetExams', 'name')
//             .select('-password -createdAt -updatedAt')
//             .sort({ admissionDate: -1, _id: -1 });

//         if (page && limit) {
//             const { pageNum, limitNum } = pageParams(page, limit);
//             query = query.skip((pageNum - 1) * limitNum).limit(limitNum);

//             const [total, students] = await Promise.all([Student.countDocuments(filterQuery), query.lean().exec()]);

//             return res.status(200).json({ 
//                 success: true,
//                 data: students, 
//                 pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } 
//             });
//         }

//         const students = await query.lean().exec();
//         res.status(200).json({ success: true, data: students });
//     } catch (error) {
//         console.error("Error fetching students:", error);
//         res.status(500).json({ message: 'Error fetching students' });
//     }
// }

// export const getStudentById = async (req: AuthRequest, res: Response) => {
//     try {
//         const student = await Student.findOne({ _id: req.user?.id, organizationId: req.user?.organizationId })
//             .populate('enrolledSubjects', 'name stream')
//             .populate('stream', 'name')
//             .populate('targetExams', 'name');

//         if (!student) return res.status(404).json({ message: 'Student not found' });
//         res.status(200).json(student);
//     } catch {
//         res.status(500).json({ message: 'Error fetching student details' });
//     }
// }

// const createStudents = async (rows: any[], organizationId: string) => {
//     const [streams, exams, subjects, freePlaces] = await Promise.all([
//         Stream.find({ organizationId }).select('name').lean(),
//         TargetExam.find({ organizationId }).select('name').lean(),
//         Subject.find({ organizationId }).select('name').lean(),
//         getFreeStudentPlaces(organizationId),
//     ]);
//     const idsByName = (docs: any[]) => new Map<string, any>(docs.map((d) => [d.name, d._id]));
//     const streamIds = idsByName(streams);
//     const examIds = idsByName(exams);
//     const subjectIds = idsByName(subjects);
//     const pick = (names: string[], ids: Map<string, any>) => names.map((n) => ids.get(n)).filter(Boolean);

//     const addedStudents: any[] = [];
//     const failedStudents: { name: string; phoneNumber: string; reason: string }[] = [];
//     const ready: { student: any; password: string }[] = [];

//     const existing = await Student.find({
//         organizationId,
//         phoneNumber: { $in: rows.map((r) => String(r?.phoneNumber ?? '').trim()) }
//     }).select('phoneNumber').lean();
//     const takenPhones = new Set(existing.map((s) => s.phoneNumber));

//     for (const row of rows) {
//         const r = row && typeof row === 'object' ? row : {};
//         const name = String(r.name ?? '').trim();
//         const phoneNumber = String(r.phoneNumber ?? '').trim();
//         const currentClass = String(r.currentClass || r.studentClass || r.class || r.standard || '').trim();
//         const academicSession = String(r.academicSession ?? '').trim().replace(/^(\d{2})(\d{2})-(\d{2})$/, '$1$2-$1$3');
//         const targetExams = toNames(r.targetExams);
//         const dob = new Date(r.dob);
//         const fail = (reason: string) =>
//             failedStudents.push({ name: name || 'Unknown', phoneNumber: phoneNumber || 'N/A', reason });

//         const missing = Object.entries({ name, phoneNumber, dob: r.dob, currentClass, academicSession, targetExams: targetExams.length })
//             .filter(([, value]) => !value)
//             .map(([key]) => key);

//         if (missing.length > 0) { fail(`Missing required fields: ${missing.join(', ')}`); continue; }
//         if (isNaN(dob.getTime())) { fail('Invalid Date of Birth format'); continue; }
//         if (takenPhones.has(phoneNumber)) { fail('A student with this phone number already exists.'); continue; }
//         if (ready.length >= freePlaces) { fail(STUDENT_LIMIT_MESSAGE); continue; }

//         takenPhones.add(phoneNumber);
//         ready.push({
//             password: String(r.password || phoneNumber),
//             student: {
//                 organizationId,
//                 name,
//                 phoneNumber,
//                 profilePhoto: r.profilePhoto ? String(r.profilePhoto) : '',
//                 dob,
//                 currentClass,
//                 academicSession,
//                 targetExams: pick(targetExams, examIds),
//                 enrolledSubjects: pick(toNames(r.enrolledSubjects), subjectIds),
//                 stream: streamIds.get(String(r.stream ?? '').trim()) ?? null,
//                 email: String(r.email ?? '').trim() || undefined,
//                 parentPhoneNumber: String(r.parentPhoneNumber ?? '').trim() || undefined,
//                 isActive: true,
//                 admissionDate: new Date(),
//             },
//         });
//     }

//     if (ready.length > 0) {
//         const numbers = await reserveEnrollmentNumbers(organizationId, ready.length);
//         for (let start = 0; start < ready.length; start += SAVE_TOGETHER) {
//             await Promise.all(ready.slice(start, start + SAVE_TOGETHER).map(async ({ student, password }, i) => {
//                 try {
//                     addedStudents.push(await Student.create({
//                         ...student,
//                         password: await hashPassword(password),
//                         enrollmentNumber: numbers[start + i],
//                     }));
//                 } catch (error: any) {
//                     failedStudents.push({
//                         name: student.name,
//                         phoneNumber: student.phoneNumber,
//                         reason: error?.code === 11000 ? 'A student with this phone number already exists.' : error.message,
//                     });
//                 }
//             }));
//         }
//     }

//     return {
//         message: 'Process completed',
//         addedCount: addedStudents.length,
//         failedCount: failedStudents.length,
//         addedStudents,
//         failedStudents,
//     };
// };

// const importStudents = async (rows: any[], req: AuthRequest, res: Response) => {
//     if (rows.length > MAX_STUDENTS_PER_IMPORT) {
//         return res.status(400).json({ message: `Add at most ${MAX_STUDENTS_PER_IMPORT} students at a time.` });
//     }
//     try {
//         const organizationId = req.user?.organizationId as string;
//         return res.status(200).json(await withLock(studentPlaces(organizationId), () => createStudents(rows, organizationId)));
//     } catch (error) {
//         if (error instanceof BusyError) return sendBusy(res);
//         console.error('Error adding students:', error);
//         return res.status(500).json({ message: 'Server error' });
//     }
// };

// export const addStudent = async (req: AuthRequest, res: Response) => {
//     if (Array.isArray(req.body.students)) return importStudents(req.body.students, req, res);
//     if (req.body.name || req.body.phoneNumber) return importStudents([req.body], req, res);
//     return res.status(400).json({ message: 'Invalid data: No student data found.' });
// };

// export const bulkAddStudents = async (req: AuthRequest, res: Response) => {
//     const { students } = req.body;
//     if (!Array.isArray(students) || students.length === 0) {
//         return res.status(400).json({ message: "Invalid data format: 'students' array is required." });
//     }
//     return importStudents(students, req, res);
// };

// const EDITABLE_FIELDS = [
//     'name', 'dob', 'phoneNumber', 'parentPhoneNumber', 'email', 'currentClass', 'password', 'stream', 'targetExams',
//     'enrolledSubjects', 'academicSession', 'admissionDate', 'isActive', 'profilePhoto', 'enrollmentNumber'
// ];

// export const updateStudent = async (req: AuthRequest, res: Response) => {
//     try {
//         const { id } = req.params;
//         const updates: any = Object.fromEntries(
//             EDITABLE_FIELDS.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])
//         );
//         const organizationId = req.user?.organizationId;


//         if (updates.enrolledSubjects && Array.isArray(updates.enrolledSubjects)) {
//             const firstItem = updates.enrolledSubjects[0];
//             const isName = typeof firstItem === 'string' && !firstItem.match(/^[0-9a-fA-F]{24}$/);

//             if (isName) {
//                 updates.enrolledSubjects = await getSubjectIds(updates.enrolledSubjects, organizationId);
//             }
//         }

//         if (updates.currentClass === '9' || updates.currentClass === '10') {
//             updates.stream = null;
//         } else if (updates.stream !== undefined && !/^[0-9a-fA-F]{24}$/.test(String(updates.stream))) {
//             updates.stream = updates.stream ? await getStreamId(String(updates.stream), organizationId) : null;
//         }

//         if (updates.targetExams && Array.isArray(updates.targetExams)) {
//             const firstItem = updates.targetExams[0];
//             const isName = typeof firstItem === 'string' && !firstItem.match(/^[0-9a-fA-F]{24}$/);

//             if (isName) {
//                 updates.targetExams = await getTargetExamIds(updates.targetExams, organizationId);
//             }
//         }

//         if (!await ownsRefs(organizationId, {
//             streams: updates.stream, targetExams: updates.targetExams, subjects: updates.enrolledSubjects
//         })) {
//             return res.status(400).json({ success: false, message: FOREIGN_REF_MESSAGE });
//         }

//         const newPassword = String(updates.password ?? '').trim();
//         if (newPassword) updates.password = await hashPassword(newPassword);
//         else delete updates.password;

//         const save = () => Student.findOneAndUpdate({ _id: id, organizationId }, { $set: updates }, { returnDocument: 'after', runValidators: true })
//             .populate('enrolledSubjects', 'name')
//             .populate('stream', 'name')
//             .populate('targetExams', 'name')
//             .exec();

//         const activating = updates.isActive && await Student.exists({ _id: id, organizationId, isActive: false });
//         const updatedStudent = activating
//             ? await withLock(studentPlaces(organizationId), async () =>
//                 await getFreeStudentPlaces(organizationId as string) > 0 ? save() : 'full' as const)
//             : await save();

//         if (updatedStudent === 'full') return res.status(409).json({ success: false, message: STUDENT_LIMIT_MESSAGE });
//         if (!updatedStudent) return res.status(404).json({ message: "Student not found" });
//         if (newPassword || updates.isActive === false) await endSessions(updatedStudent._id);

//         res.status(200).json({ success: true, message: "Student updated", student: updatedStudent });
//     } catch (error: any) {
//         if (error?.code === 11000) {
//             return res.status(409).json({ success: false, message: 'Another student already has this phone number or enrollment number.' });
//         }
//         if (error?.name === 'ValidationError' || error?.name === 'CastError') {
//             return res.status(400).json({ success: false, message: 'Please check the details and try again.' });
//         }
//         if (error instanceof BusyError) return sendBusy(res);
//         console.error('Error updating student:', error);
//         res.status(500).json({ message: 'Error updating student' });
//     }
// }

// export const toggleStudentStatus = async (req: AuthRequest, res: Response) => {
//     try {
//         const { id } = req.params;
//         const student = await Student.findOne({ _id: id, organizationId: req.user?.organizationId });

//         if (!student) return res.status(404).json({ message: "Student not found" });

//         const turnOn = !student.isActive;
//         const save = async () => {
//             if (turnOn && await getFreeStudentPlaces(String(student.organizationId)) <= 0) return false;
//             await Student.updateOne({ _id: student._id }, { $set: { isActive: turnOn } });
//             return true;
//         };
//         if (!(turnOn ? await withLock(studentPlaces(student.organizationId), save) : await save())) {
//             return res.status(409).json({ success: false, message: STUDENT_LIMIT_MESSAGE });
//         }
//         if (!turnOn) await endSessions(student._id);

//         res.status(200).json({ success: true, message: `Student marked as ${turnOn ? 'Active' : 'Inactive'}` });
//     } catch (error) {
//         if (error instanceof BusyError) return sendBusy(res);
//         console.error('Error updating status:', error);
//         res.status(500).json({ message: 'Error updating status' });
//     }
// }

// export const deleteStudent = async (req: AuthRequest, res: Response) => {
//     try {
//         const { id } = req.params;
//         if (!id) return res.status(400).json({ success: false, message: 'ID required' });
//         const deletedStudent = await Student.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });
//         if (!deletedStudent) return res.status(404).json({ success: false, message: 'Not found' });

//         const byStudent = { studentId: deletedStudent._id, organizationId: req.user?.organizationId };
//         const paidFees = await FeePayment.distinct('studentFeeId', byStudent);
//         await Promise.all([
//             endSessions(deletedStudent._id),
//             Attendance.deleteMany(byStudent),
//             Result.deleteMany(byStudent),
//             StudentFee.deleteMany({ ...byStudent, _id: { $nin: paidFees } }),
//         ]);

//         return res.status(200).json({ success: true, message: 'Student deleted', deletedStudent });
//     } catch (error) {
//         return res.status(500).json({ success: false, message: 'Server Error' });
//     }
// };


// export const getAllActiveStudents = async (req: AuthRequest, res: Response) => {
//     try {
//         const { page, limit } = req.query;
//         let query = Student.find({ isActive: true, organizationId: req.user?.organizationId })
//             .populate({
//                 path: 'enrolledSubjects',
//                 model: Subject,
//                 select: 'name stream'
//             })
//             .populate('stream', 'name')
//             .populate('targetExams', 'name')
//             .select('-password -createdAt -updatedAt')
//             .sort({ admissionDate: -1, _id: -1 });

//         if (page && limit) {
//             const { pageNum, limitNum } = pageParams(page, limit);
//             query = query.skip((pageNum - 1) * limitNum).limit(limitNum);

//             const [total, students] = await Promise.all([Student.countDocuments({ isActive: true, organizationId: req.user?.organizationId }), query.lean().exec()]);

//             return res.status(200).json({ 
//                 data: students, 
//                 pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) } 
//             });
//         }

//         const students = await query.lean().exec();
//         res.status(200).json(students);
//     } catch (error) {
//         console.error("Error fetching students:", error);
//         res.status(500).json({ message: 'Error fetching students' });
//     }
// }


// export const changePassword = async (req: AuthRequest, res: Response) => {
//     try {
//         const current = String(req.body.current ?? '');
//         const newPassword = String(req.body.new ?? '');
//         const userId = req.user?.id;

//         if (!userId) {
//             return res.status(401).json({ message: "Unauthorized: User not found." });
//         }

//         if (!current || !newPassword) {
//             return res.status(400).json({ message: "Please provide both current and new passwords." });
//         }

//         if (newPassword.length < MIN_PASSWORD_LENGTH) {
//             return res.status(400).json({ message: `New password must have at least ${MIN_PASSWORD_LENGTH} characters.` });
//         }

//         if (await hit(`change-password:${userId}`) > MAX_PASSWORD_TRIES) {
//             return res.status(429).json({ message: 'Too many tries. Please wait 15 minutes and try again.' });
//         }

//         const student = await Student.findOne({ _id: userId, organizationId: req.user?.organizationId });

//         if (!student) {
//             return res.status(404).json({ message: "User not found." });
//         }

//         const isMatch = await bcrypt.compare(current, student.password);
//         if (!isMatch) {
//             return res.status(400).json({ message: "Incorrect current password." });
//         }

//         const hashedPassword = await hashPassword(newPassword);

//         student.password = hashedPassword;
//         await student.save();
//         await endSessions(student._id, readRefreshToken(req));

//         return res.status(200).json({
//             success: true,
//             message: "Password updated successfully."
//         });

//     } catch (error) {
//         console.error("Change Password Error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Server error while updating password."
//         });
//     }
// };

// export const getActiveStudentCount = async (organizationId: string) => {
//     try {
//         const count = await Student.countDocuments({ isActive: true, organizationId });
//         return count;
//     } catch (error) {
//         return { message: "Error fetching active student count", error };
//     }
// };

// export const getAllStudentProfiles = async (req: AuthRequest, res: Response) => {
//     try {
//         const students = await Student.find({ isActive: true, organizationId: req.user?.organizationId })
//             .select('enrollmentNumber profilePhoto -_id')
//             .lean();

//         res.status(200).json({ success: true, data: students });
//     } catch (error) {
//         console.error("Error fetching student profiles:", error);
//         res.status(500).json({ success: false, message: 'Error fetching student profiles' });
//     }
// };



import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middlewares/verifyAuth';
import Attendance from '../models/Attendance';
import Counter from '../models/Counter';
import FeePayment from '../models/FeePayment';
import Organization from '../models/Organization';
import Result from '../models/Result';
import Stream from '../models/Stream';
import Student from '../models/Student';
import StudentFee from '../models/StudentFee';
import Subject from '../models/Subject';
import TargetExam from '../models/TargetExam';
import {
    uploadBufferToCloudinary,
    deleteFromCloudinary,
    resolveAssetPublicId,
} from '../utils/cloudinary.services';
import { FOREIGN_REF_MESSAGE, ownsRefs } from '../utils/ownRefs';
import { BUSY_MESSAGE, BusyError, withLock } from '../utils/lock';
import { hit } from '../utils/loginLimit';
import { escapeRegex, pageParams } from '../utils/parseInput';
import { endSessions, readRefreshToken } from '../utils/sessions';
import { getFreeStudentPlaces, STUDENT_LIMIT_MESSAGE } from '../utils/studentLimit';

const MAX_STUDENTS_PER_IMPORT = 2000;
const SAVE_TOGETHER = 20;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_TRIES = 10;

const studentPlaces = (organizationId: unknown) => `students:${organizationId}`;

const sendBusy = (res: Response) => res.status(409).json({ success: false, message: BUSY_MESSAGE });

const hashPassword = (password: string) => bcrypt.hash(password, 10);

const toNames = (input: unknown): string[] =>
    (Array.isArray(input) ? input : String(input ?? '').split(/[|,]/)).map((n) => String(n).trim()).filter(Boolean);

const getSubjectIds = async (input: unknown, organizationId?: string) =>
    (await Subject.find({ name: { $in: toNames(input) }, organizationId }).select('_id').lean()).map((s) => s._id);

const getStreamId = async (streamName: string, organizationId?: string) => {
    if (!streamName || streamName.toUpperCase() === 'N/A') return null;
    const streamDoc = await Stream.findOne({ name: streamName, organizationId }).select('_id').lean();
    return streamDoc ? streamDoc._id : null;
};

const getTargetExamIds = async (input: unknown, organizationId?: string) =>
    (await TargetExam.find({ name: { $in: toNames(input) }, organizationId }).select('_id').lean()).map((e) => e._id);

const reserveEnrollmentNumbers = async (organizationId: string, count: number): Promise<string[]> => {
    const org = await Organization.findById(organizationId).select('slug').lean();
    const prefix = org?.slug ? org.slug.substring(0, 3).toUpperCase() : 'STU';
    const counter = await Counter.findByIdAndUpdate(
        `enrollmentNumber_${organizationId}`,
        { $inc: { sequence_value: count } },
        { returnDocument: 'after', upsert: true }
    );
    const first = counter.sequence_value - count + 1;
    return Array.from({ length: count }, (_, i) => `${prefix}${String(first + i).padStart(7, '0')}`);
};

export const getAllStudents = async (req: AuthRequest, res: Response) => {
    try {
        const { page, limit, search, currentClass, stream, targetExams, isActive } = req.query;

        const filterQuery: any = { organizationId: req.user?.organizationId };

        if (search) {
            const term = escapeRegex(String(search).slice(0, 100));
            filterQuery.$or = [
                { name: { $regex: term, $options: 'i' } },
                { enrollmentNumber: { $regex: term, $options: 'i' } },
                { phoneNumber: { $regex: term, $options: 'i' } },
                { email: { $regex: term, $options: 'i' } }
            ];
        }

        if (currentClass) {
            filterQuery.currentClass = String(currentClass);
        }

        if (stream) {
            const streamId = await getStreamId(String(stream), req.user?.organizationId);
            if (streamId) {
                filterQuery.stream = streamId;
            }
        }

        if (targetExams) {
            const targetExamIds = await getTargetExamIds(targetExams, req.user?.organizationId);
            if (targetExamIds.length > 0) {
                filterQuery.targetExams = { $in: targetExamIds };
            }
        }

        if (isActive !== undefined && isActive !== '') {
            filterQuery.isActive = isActive === 'true';
        }

        let query = Student.find(filterQuery)
            .populate({
                path: 'enrolledSubjects',
                model: Subject,
                select: 'name stream'
            })
            .populate('stream', 'name')
            .populate('targetExams', 'name')
            .select('-password -createdAt -updatedAt')
            .sort({ admissionDate: -1, _id: -1 });

        if (page && limit) {
            const { pageNum, limitNum } = pageParams(page, limit);
            query = query.skip((pageNum - 1) * limitNum).limit(limitNum);

            const [total, students] = await Promise.all([Student.countDocuments(filterQuery), query.lean().exec()]);

            return res.status(200).json({
                success: true,
                data: students,
                pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
            });
        }

        const students = await query.lean().exec();
        res.status(200).json({ success: true, data: students });
    } catch (error) {
        console.error("Error fetching students:", error);
        res.status(500).json({ message: 'Error fetching students' });
    }
};

export const getStudentById = async (req: AuthRequest, res: Response) => {
    try {
        const student = await Student.findOne({ _id: req.user?.id, organizationId: req.user?.organizationId })
            .populate('enrolledSubjects', 'name stream')
            .populate('stream', 'name')
            .populate('targetExams', 'name');

        if (!student) return res.status(404).json({ message: 'Student not found' });
        res.status(200).json(student);
    } catch {
        res.status(500).json({ message: 'Error fetching student details' });
    }
};

const createStudents = async (rows: any[], organizationId: string) => {
    const [streams, exams, subjects, freePlaces] = await Promise.all([
        Stream.find({ organizationId }).select('name').lean(),
        TargetExam.find({ organizationId }).select('name').lean(),
        Subject.find({ organizationId }).select('name').lean(),
        getFreeStudentPlaces(organizationId),
    ]);
    const idsByName = (docs: any[]) => new Map<string, any>(docs.map((d) => [d.name, d._id]));
    const streamIds = idsByName(streams);
    const examIds = idsByName(exams);
    const subjectIds = idsByName(subjects);
    const pick = (names: string[], ids: Map<string, any>) => names.map((n) => ids.get(n)).filter(Boolean);

    const addedStudents: any[] = [];
    const failedStudents: { name: string; phoneNumber: string; reason: string }[] = [];
    const ready: { student: any; password: string }[] = [];

    const existing = await Student.find({
        organizationId,
        phoneNumber: { $in: rows.map((r) => String(r?.phoneNumber ?? '').trim()) }
    }).select('phoneNumber').lean();
    const takenPhones = new Set(existing.map((s) => s.phoneNumber));

    for (const row of rows) {
        const r = row && typeof row === 'object' ? row : {};
        const name = String(r.name ?? '').trim();
        const phoneNumber = String(r.phoneNumber ?? '').trim();
        const currentClass = String(r.currentClass || r.studentClass || r.class || r.standard || '').trim();
        const academicSession = String(r.academicSession ?? '').trim().replace(/^(\d{2})(\d{2})-(\d{2})$/, '$1$2-$1$3');
        const targetExams = toNames(r.targetExams);
        const dob = new Date(r.dob);
        const fail = (reason: string) =>
            failedStudents.push({ name: name || 'Unknown', phoneNumber: phoneNumber || 'N/A', reason });

        const missing = Object.entries({ name, phoneNumber, dob: r.dob, currentClass, academicSession, targetExams: targetExams.length })
            .filter(([, value]) => !value)
            .map(([key]) => key);

        if (missing.length > 0) { fail(`Missing required fields: ${missing.join(', ')}`); continue; }
        if (isNaN(dob.getTime())) { fail('Invalid Date of Birth format'); continue; }
        if (takenPhones.has(phoneNumber)) { fail('A student with this phone number already exists.'); continue; }
        if (ready.length >= freePlaces) { fail(STUDENT_LIMIT_MESSAGE); continue; }

        takenPhones.add(phoneNumber);
        const profilePhoto = r.profilePhoto ? String(r.profilePhoto).trim() : '';
        const profilePhotoPublicId = r.profilePhotoPublicId
            ? String(r.profilePhotoPublicId).trim()
            : (resolveAssetPublicId(null, profilePhoto) || '');

        ready.push({
            password: String(r.password || phoneNumber),
            student: {
                organizationId,
                name,
                phoneNumber,
                profilePhoto,
                profilePhotoPublicId,
                dob,
                currentClass,
                academicSession,
                targetExams: pick(targetExams, examIds),
                enrolledSubjects: pick(toNames(r.enrolledSubjects), subjectIds),
                stream: streamIds.get(String(r.stream ?? '').trim()) ?? null,
                email: String(r.email ?? '').trim() || undefined,
                parentPhoneNumber: String(r.parentPhoneNumber ?? '').trim() || undefined,
                isActive: true,
                admissionDate: new Date(),
            },
        });
    }

    if (ready.length > 0) {
        const numbers = await reserveEnrollmentNumbers(organizationId, ready.length);
        for (let start = 0; start < ready.length; start += SAVE_TOGETHER) {
            await Promise.all(ready.slice(start, start + SAVE_TOGETHER).map(async ({ student, password }, i) => {
                try {
                    addedStudents.push(await Student.create({
                        ...student,
                        password: await hashPassword(password),
                        enrollmentNumber: numbers[start + i],
                    }));
                } catch (error: any) {
                    failedStudents.push({
                        name: student.name,
                        phoneNumber: student.phoneNumber,
                        reason: error?.code === 11000 ? 'A student with this phone number already exists.' : error.message,
                    });
                }
            }));
        }
    }

    return {
        message: 'Process completed',
        addedCount: addedStudents.length,
        failedCount: failedStudents.length,
        addedStudents,
        failedStudents,
    };
};

const importStudents = async (rows: any[], req: AuthRequest, res: Response) => {
    if (rows.length > MAX_STUDENTS_PER_IMPORT) {
        return res.status(400).json({ message: `Add at most ${MAX_STUDENTS_PER_IMPORT} students at a time.` });
    }
    try {
        const organizationId = req.user?.organizationId as string;
        return res.status(200).json(await withLock(studentPlaces(organizationId), () => createStudents(rows, organizationId)));
    } catch (error) {
        if (error instanceof BusyError) return sendBusy(res);
        console.error('Error adding students:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

export const addStudent = async (req: AuthRequest, res: Response) => {
    if (Array.isArray(req.body.students)) return importStudents(req.body.students, req, res);
    if (req.body.name || req.body.phoneNumber) return importStudents([req.body], req, res);
    return res.status(400).json({ message: 'Invalid data: No student data found.' });
};

export const bulkAddStudents = async (req: AuthRequest, res: Response) => {
    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
        return res.status(400).json({ message: "Invalid data format: 'students' array is required." });
    }
    return importStudents(students, req, res);
};

export const uploadStudentProfilePhoto = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Image file is required' });
        }

        const organizationId = String(req.user?.organizationId || 'org');
        const folder = `students/${organizationId}/profiles`;
        const uploaded = await uploadBufferToCloudinary(req.file.buffer, folder);

        const previousPublicId = resolveAssetPublicId(
            req.body?.previousPublicId as string | undefined,
            req.body?.previousUrl as string | undefined
        );

        if (previousPublicId && previousPublicId !== uploaded.publicId) {
            try {
                await deleteFromCloudinary(previousPublicId);
            } catch (cleanupErr) {
                console.error('Failed to delete previous student photo:', cleanupErr);
            }
        }

        return res.status(200).json({
            success: true,
            data: {
                url: uploaded.url,
                publicId: uploaded.publicId,
            },
        });
    } catch (error: any) {
        console.error('Student photo upload error:', error);
        return res.status(500).json({
            success: false,
            message: error?.message || 'Failed to upload profile photo',
        });
    }
};

const EDITABLE_FIELDS = [
    'name', 'dob', 'phoneNumber', 'parentPhoneNumber', 'email', 'currentClass', 'password', 'stream', 'targetExams',
    'enrolledSubjects', 'academicSession', 'admissionDate', 'isActive', 'profilePhoto', 'profilePhotoPublicId', 'enrollmentNumber'
];

export const updateStudent = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const updates: any = Object.fromEntries(
            EDITABLE_FIELDS.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])
        );
        const organizationId = req.user?.organizationId;

        if (updates.enrolledSubjects && Array.isArray(updates.enrolledSubjects)) {
            const firstItem = updates.enrolledSubjects[0];
            const isName = typeof firstItem === 'string' && !firstItem.match(/^[0-9a-fA-F]{24}$/);

            if (isName) {
                updates.enrolledSubjects = await getSubjectIds(updates.enrolledSubjects, organizationId);
            }
        }

        if (updates.currentClass === '9' || updates.currentClass === '10') {
            updates.stream = null;
        } else if (updates.stream !== undefined && !/^[0-9a-fA-F]{24}$/.test(String(updates.stream))) {
            updates.stream = updates.stream ? await getStreamId(String(updates.stream), organizationId) : null;
        }

        if (updates.targetExams && Array.isArray(updates.targetExams)) {
            const firstItem = updates.targetExams[0];
            const isName = typeof firstItem === 'string' && !firstItem.match(/^[0-9a-fA-F]{24}$/);

            if (isName) {
                updates.targetExams = await getTargetExamIds(updates.targetExams, organizationId);
            }
        }

        if (!await ownsRefs(organizationId, {
            streams: updates.stream, targetExams: updates.targetExams, subjects: updates.enrolledSubjects
        })) {
            return res.status(400).json({ success: false, message: FOREIGN_REF_MESSAGE });
        }

        const existingStudent = await Student.findOne({ _id: id, organizationId })
            .select('profilePhoto profilePhotoPublicId')
            .lean();
        if (!existingStudent) return res.status(404).json({ message: "Student not found" });

        if (updates.profilePhoto === '' && updates.profilePhotoPublicId === undefined) {
            updates.profilePhotoPublicId = '';
        }

        const prevPhotoId = resolveAssetPublicId(
            existingStudent.profilePhotoPublicId,
            existingStudent.profilePhoto
        );
        const nextPhotoId = updates.profilePhotoPublicId !== undefined
            ? resolveAssetPublicId(updates.profilePhotoPublicId, updates.profilePhoto)
            : undefined;

        const newPassword = String(updates.password ?? '').trim();
        if (newPassword) updates.password = await hashPassword(newPassword);
        else delete updates.password;

        const save = () => Student.findOneAndUpdate({ _id: id, organizationId }, { $set: updates }, { returnDocument: 'after', runValidators: true })
            .populate('enrolledSubjects', 'name')
            .populate('stream', 'name')
            .populate('targetExams', 'name')
            .exec();

        const activating = updates.isActive && await Student.exists({ _id: id, organizationId, isActive: false });
        const updatedStudent = activating
            ? await withLock(studentPlaces(organizationId), async () =>
                await getFreeStudentPlaces(organizationId as string) > 0 ? save() : 'full' as const)
            : await save();

        if (updatedStudent === 'full') return res.status(409).json({ success: false, message: STUDENT_LIMIT_MESSAGE });
        if (!updatedStudent) return res.status(404).json({ message: "Student not found" });

        if (nextPhotoId !== undefined && prevPhotoId && prevPhotoId !== nextPhotoId) {
            try {
                await deleteFromCloudinary(prevPhotoId);
            } catch (cleanupErr) {
                console.error('Failed to delete previous student photo:', cleanupErr);
            }
        }

        if (newPassword || updates.isActive === false) await endSessions(updatedStudent._id);

        res.status(200).json({ success: true, message: "Student updated", student: updatedStudent });
    } catch (error: any) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: 'Another student already has this phone number or enrollment number.' });
        }
        if (error?.name === 'ValidationError' || error?.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Please check the details and try again.' });
        }
        if (error instanceof BusyError) return sendBusy(res);
        console.error('Error updating student:', error);
        res.status(500).json({ message: 'Error updating student' });
    }
};

export const toggleStudentStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const student = await Student.findOne({ _id: id, organizationId: req.user?.organizationId });

        if (!student) return res.status(404).json({ message: "Student not found" });

        const turnOn = !student.isActive;
        const save = async () => {
            if (turnOn && await getFreeStudentPlaces(String(student.organizationId)) <= 0) return false;
            await Student.updateOne({ _id: student._id }, { $set: { isActive: turnOn } });
            return true;
        };
        if (!(turnOn ? await withLock(studentPlaces(student.organizationId), save) : await save())) {
            return res.status(409).json({ success: false, message: STUDENT_LIMIT_MESSAGE });
        }
        if (!turnOn) await endSessions(student._id);

        res.status(200).json({ success: true, message: `Student marked as ${turnOn ? 'Active' : 'Inactive'}` });
    } catch (error) {
        if (error instanceof BusyError) return sendBusy(res);
        console.error('Error updating status:', error);
        res.status(500).json({ message: 'Error updating status' });
    }
};

export const deleteStudent = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!id) return res.status(400).json({ success: false, message: 'ID required' });
        const deletedStudent = await Student.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });
        if (!deletedStudent) return res.status(404).json({ success: false, message: 'Not found' });

        const photoId = resolveAssetPublicId(deletedStudent.profilePhotoPublicId, deletedStudent.profilePhoto);
        if (photoId) {
            try {
                await deleteFromCloudinary(photoId);
            } catch (cleanupErr) {
                console.error('Failed to delete student photo on delete:', cleanupErr);
            }
        }

        const byStudent = { studentId: deletedStudent._id, organizationId: req.user?.organizationId };
        const paidFees = await FeePayment.distinct('studentFeeId', byStudent);
        await Promise.all([
            endSessions(deletedStudent._id),
            Attendance.deleteMany(byStudent),
            Result.deleteMany(byStudent),
            StudentFee.deleteMany({ ...byStudent, _id: { $nin: paidFees } }),
        ]);

        return res.status(200).json({ success: true, message: 'Student deleted', deletedStudent });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};

export const getAllActiveStudents = async (req: AuthRequest, res: Response) => {
    try {
        const { page, limit } = req.query;
        let query = Student.find({ isActive: true, organizationId: req.user?.organizationId })
            .populate({
                path: 'enrolledSubjects',
                model: Subject,
                select: 'name stream'
            })
            .populate('stream', 'name')
            .populate('targetExams', 'name')
            .select('-password -createdAt -updatedAt')
            .sort({ admissionDate: -1, _id: -1 });

        if (page && limit) {
            const { pageNum, limitNum } = pageParams(page, limit);
            query = query.skip((pageNum - 1) * limitNum).limit(limitNum);

            const [total, students] = await Promise.all([Student.countDocuments({ isActive: true, organizationId: req.user?.organizationId }), query.lean().exec()]);

            return res.status(200).json({
                data: students,
                pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
            });
        }

        const students = await query.lean().exec();
        res.status(200).json(students);
    } catch (error) {
        console.error("Error fetching students:", error);
        res.status(500).json({ message: 'Error fetching students' });
    }
};

export const changePassword = async (req: AuthRequest, res: Response) => {
    try {
        const current = String(req.body.current ?? '');
        const newPassword = String(req.body.new ?? '');
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized: User not found." });
        }

        if (!current || !newPassword) {
            return res.status(400).json({ message: "Please provide both current and new passwords." });
        }

        if (newPassword.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({ message: `New password must have at least ${MIN_PASSWORD_LENGTH} characters.` });
        }

        if (await hit(`change-password:${userId}`) > MAX_PASSWORD_TRIES) {
            return res.status(429).json({ message: 'Too many tries. Please wait 15 minutes and try again.' });
        }

        const student = await Student.findOne({ _id: userId, organizationId: req.user?.organizationId });

        if (!student) {
            return res.status(404).json({ message: "User not found." });
        }

        const isMatch = await bcrypt.compare(current, student.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Incorrect current password." });
        }

        const hashedPassword = await hashPassword(newPassword);

        student.password = hashedPassword;
        await student.save();
        await endSessions(student._id, readRefreshToken(req));

        return res.status(200).json({
            success: true,
            message: "Password updated successfully."
        });
    } catch (error) {
        console.error("Change Password Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while updating password."
        });
    }
};

export const getActiveStudentCount = async (organizationId: string) => {
    try {
        const count = await Student.countDocuments({ isActive: true, organizationId });
        return count;
    } catch (error) {
        return { message: "Error fetching active student count", error };
    }
};

export const getAllStudentProfiles = async (req: AuthRequest, res: Response) => {
    try {
        const students = await Student.find({ isActive: true, organizationId: req.user?.organizationId })
            .select('enrollmentNumber profilePhoto profilePhotoPublicId -_id')
            .lean();

        res.status(200).json({ success: true, data: students });
    } catch (error) {
        console.error("Error fetching student profiles:", error);
        res.status(500).json({ success: false, message: 'Error fetching student profiles' });
    }
};