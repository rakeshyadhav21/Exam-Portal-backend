import {Router} from 'express';
import * as c from '../controllers/attemptController.js';
import {protect} from '../middleware/auth.js';
const r=Router();r.use(protect);r.get('/:id',c.getAttempt);r.put('/:id/answers/:questionId',c.saveAnswer);r.post('/:id/submit',c.submitAttempt);r.post('/:id/events',c.addEvent);r.get('/:id/events',c.listEvents);export default r;
