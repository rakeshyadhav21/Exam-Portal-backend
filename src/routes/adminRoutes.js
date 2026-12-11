import {Router} from 'express';
import * as c from '../controllers/adminController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect,authorize('admin'));r.get('/settings',c.getSettings);r.put('/settings',c.saveSettings);r.get('/audit-logs',c.getAuditLogs);r.get('/health',c.systemHealth);r.put('/languages',c.saveLanguageSettings);export default r;
