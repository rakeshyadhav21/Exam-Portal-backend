import {Router} from 'express';
import * as c from '../controllers/questionController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect,authorize('examiner','admin'));
r.get('/',c.listQuestions);r.post('/',c.createQuestion);r.post('/import',c.importQuestions);r.get('/:id',c.getQuestion);r.put('/:id',c.updateQuestion);r.get('/:id/test-cases',c.getTestCases);r.put('/:id/test-cases',c.saveTestCases);
export default r;
