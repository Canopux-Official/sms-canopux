import express from 'express';
import { getAllSubjects, addSubject, updateSubject, deleteSubject, getAllActiveSubjects } from '../../controllers/subjectController';
import verifyAuth from '../../middlewares/verifyAuth';
import { requirePermission } from '../../middlewares/requirePermission';

const router = express.Router();

router.get('/all', verifyAuth, getAllSubjects); // Note: Controller returns { subjects: [...] }
router.post('/add', verifyAuth, requirePermission('subjects'), addSubject);
router.put('/update/:id', verifyAuth, requirePermission('subjects'), updateSubject);
router.delete('/delete/:id', verifyAuth, requirePermission('subjects'), deleteSubject);
router.get('/getActiveSubjects', verifyAuth, getAllActiveSubjects)

export default router;