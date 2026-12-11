import {Router} from 'express';
import * as c from '../controllers/analyticsController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect);r.get('/student',authorize('student'),c.studentAnalytics);r.get('/admin',authorize('admin'),c.adminAnalytics);r.get('/exams/:id',authorize('examiner','admin'),c.examAnalytics);r.get('/exams/:id/export',authorize('examiner','admin'),c.exportExamCsv);export default r;
