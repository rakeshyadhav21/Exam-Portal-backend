import {Router} from 'express';
import * as c from '../controllers/notificationController.js';
import {protect} from '../middleware/auth.js';
const r=Router();r.use(protect);r.get('/',c.listNotifications);r.patch('/:id/read',c.markRead);r.post('/read-all',c.markAllRead);export default r;
