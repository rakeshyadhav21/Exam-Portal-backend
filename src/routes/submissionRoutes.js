import {Router} from 'express';
import {protect} from '../middleware/auth.js';
import {getSubmission,getSubmissionResults} from '../controllers/codeController.js';
const r=Router();r.use(protect);r.get('/:id',getSubmission);r.get('/:id/results',getSubmissionResults);export default r;
