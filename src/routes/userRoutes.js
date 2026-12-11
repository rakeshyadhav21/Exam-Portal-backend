import {Router} from 'express';
import * as c from '../controllers/userController.js';
import {protect,authorize} from '../middleware/auth.js';
const r=Router();r.use(protect,authorize('admin'));
r.get('/',c.listUsers);r.post('/',c.createUser);r.post('/import',c.importUsers);r.get('/:id',c.getUser);r.put('/:id',c.updateUser);r.patch('/:id/status',c.setUserStatus);
export default r;
