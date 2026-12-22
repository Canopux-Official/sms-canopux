// import express from 'express';
// import {
//     getAllStudents,
//     addStudent,
//     updateStudent,
//     toggleStudentStatus,
//     bulkAddStudents,
//     deleteStudent,
//     getAllActiveStudents
// } from '../../controllers/studentController';
// import verifyAuth from '../../middlewares/verifyAuth';
// import { requirePermission } from '../../middlewares/requirePermission';

// const router = express.Router();

// router.get('/getAllStudents', verifyAuth, requirePermission(['students', 'session', 'fees']), getAllStudents);
// router.post('/add', verifyAuth, requirePermission('students'), addStudent);
// router.post('/bulk-add', verifyAuth, requirePermission('students'), bulkAddStudents);
// router.put('/update/:id', verifyAuth, requirePermission(['students', 'session']), updateStudent);
// router.put('/toggle-status/:id', verifyAuth, requirePermission('students'), toggleStudentStatus);
// router.delete('/deleteStudent/:id', verifyAuth, requirePermission('students'), deleteStudent);
// router.get('/getAllActiveStudent', verifyAuth, requirePermission(['students', 'session', 'attendance', 'upload']), getAllActiveStudents);

// export default router;


import express from 'express';
import {
    getAllStudents,
    addStudent,
    updateStudent,
    toggleStudentStatus,
    bulkAddStudents,
    deleteStudent,
    getAllActiveStudents,
    uploadStudentProfilePhoto,
} from '../../controllers/studentController';
import verifyAuth from '../../middlewares/verifyAuth';
import { requirePermission } from '../../middlewares/requirePermission';
import { imageUpload } from '../../middlewares/multer';

const router = express.Router();

router.get('/getAllStudents', verifyAuth, requirePermission(['students', 'session', 'fees']), getAllStudents);
router.post('/add', verifyAuth, requirePermission('students'), addStudent);
router.post('/bulk-add', verifyAuth, requirePermission('students'), bulkAddStudents);
router.post(
    '/upload-profile-photo',
    verifyAuth,
    requirePermission('students'),
    imageUpload.single('image'),
    uploadStudentProfilePhoto
);
router.put('/update/:id', verifyAuth, requirePermission(['students', 'session']), updateStudent);
router.put('/toggle-status/:id', verifyAuth, requirePermission('students'), toggleStudentStatus);
router.delete('/deleteStudent/:id', verifyAuth, requirePermission('students'), deleteStudent);
router.get('/getAllActiveStudent', verifyAuth, requirePermission(['students', 'session', 'attendance', 'upload']), getAllActiveStudents);

export default router;