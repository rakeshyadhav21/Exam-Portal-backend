import { verifyAccessToken } from '../utils/tokens.js';
import User from '../models/User.js';
import { unauthorized, forbidden } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw unauthorized();
  let payload;
  try { payload = verifyAccessToken(token); } catch { throw unauthorized('Invalid or expired access token'); }
  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) throw unauthorized('Session is no longer valid');
  req.user = user;
  next();
});
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  next();
};
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return next();
  try {
    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (user?.isActive && user.tokenVersion === payload.tokenVersion) req.user = user;
  } catch { /* public endpoint; invalid optional credentials are ignored */ }
  next();
});
