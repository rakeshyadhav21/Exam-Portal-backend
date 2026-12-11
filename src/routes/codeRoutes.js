import {Router} from 'express';
import * as c from '../controllers/codeController.js';
import {protect} from '../middleware/auth.js';
import {codeLimiter} from './limiters.js';
const r=Router();r.use(protect,codeLimiter);r.post('/run',c.runCode);r.post('/submit',c.submitCode);export default r;
