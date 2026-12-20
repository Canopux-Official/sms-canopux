import express from 'express';
import verifyAuth from '../../middlewares/verifyAuth';
import { requirePermission } from '../../middlewares/requirePermission';
import {
  createTest,
  getAllTests,
  getTestById,
  updateTest,
  deleteTest,
  getEligibleStudents,
  assignStudents,
  getMarksEntry,
  saveMarksEntry,
  publishTest,
  unpublishTest
} from '../../controllers/marksController';

import { oneAtATime } from '../../utils/lock';

const oneTestAtATime = oneAtATime((req) => `test:${req.params.id}`);

const router = express.Router();

router.post('/create-test', verifyAuth, requirePermission('marks'), createTest);
router.get('/all-tests', verifyAuth, requirePermission('marks'), getAllTests);
router.get('/test/:id', verifyAuth, requirePermission('marks'), getTestById);
router.put('/update-test/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, updateTest);
router.delete('/delete-test/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, deleteTest);

router.get('/eligible-students/:id', verifyAuth, requirePermission('marks'), getEligibleStudents);
router.post('/assign/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, assignStudents);

router.get('/entry/:id', verifyAuth, requirePermission('marks'), getMarksEntry);
router.patch('/entry/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, saveMarksEntry);

router.post('/publish/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, publishTest);
router.post('/unpublish/:id', verifyAuth, requirePermission('marks'), oneTestAtATime, unpublishTest);

export default router;
