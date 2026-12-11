import {Router} from 'express';
import * as c from '../controllers/attemptController.js';
import {gradeAnswer} from '../controllers/gradingController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect);r.get('/:id',c.getAttempt);r.get('/:id/results',c.getAttemptResults);r.put('/:id/answers/:questionId',c.saveAnswer);r.post('/:id/submit',c.submitAttempt);r.post('/:id/events',c.addEvent);r.get('/:id/events',c.listEvents);r.put('/:id/grade',authorize('examiner','admin'),gradeAnswer);export default r;
