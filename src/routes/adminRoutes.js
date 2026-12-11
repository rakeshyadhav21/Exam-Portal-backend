import {Router} from 'express';
import * as c from '../controllers/adminController.js';
import * as org from '../controllers/orgController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect,authorize('admin'));
r.get('/settings',c.getSettings);r.put('/settings',c.saveSettings);r.get('/audit-logs',c.getAuditLogs);r.get('/health',c.systemHealth);r.put('/languages',c.saveLanguageSettings);
r.get('/institutions',org.listInstitutions);r.post('/institutions',org.createInstitution);r.patch('/institutions/:id',org.updateInstitution);
r.get('/groups',org.listGroups);r.post('/groups',org.createGroup);r.patch('/groups/:id',org.updateGroup);r.post('/groups/:id/members',org.addGroupMembers);r.delete('/groups/:id/members/:userId',org.removeGroupMember);
export default r;
