import { forbidden } from '../utils/apiError.js';
export function ownsDocument(getter) {
  return async (req, _res, next) => {
    try {
      const doc = await getter(req);
      if (!doc) return next();
      if (req.user.role !== 'admin' && String(doc.createdBy || doc.owner || '') !== String(req.user._id)) throw forbidden('You do not own this resource');
      req.ownedResource = doc;
      next();
    } catch (error) { next(error); }
  };
}
