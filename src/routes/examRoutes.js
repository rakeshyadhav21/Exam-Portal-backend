import {Router} from 'express';
import * as c from '../controllers/examController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect);
r.get('/',c.listExams);r.post('/',authorize('examiner','admin'),c.createExam);r.get('/:id',c.getExam);r.put('/:id',authorize('examiner','admin'),c.updateExam);
r.post('/:id/publish',authorize('examiner','admin'),c.publishExam);r.post('/:id/assign',authorize('examiner','admin'),c.assignCandidates);r.post('/:id/release-results',authorize('examiner','admin'),c.releaseResults);
r.post('/:id/attempts',authorize('student'),c.startAttempt);r.get('/:id/monitoring',authorize('examiner','admin'),c.getMonitoring);r.get('/:id/grading-queue',authorize('examiner','admin'),c.getGradingQueue);
export default r;
