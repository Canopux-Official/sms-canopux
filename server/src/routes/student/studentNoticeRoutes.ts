import express from 'express';
import noticeController from '../../controllers/noticeController';
import verifyAuth from '../../middlewares/verifyAuth';



const router = express.Router();

router.get('/', verifyAuth, noticeController.getNoticesForStudent);
router.get('/notices/:id', verifyAuth, noticeController.getNoticeById);


export default router
