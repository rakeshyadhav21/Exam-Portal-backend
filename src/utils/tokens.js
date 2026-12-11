import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, tokenVersion: user.tokenVersion }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL, issuer: 'exam-portal-api', audience: 'exam-portal-client' });
}
export function signRefreshToken(user, tokenId) {
  return jwt.sign({ sub: user.id, jti: tokenId, tokenVersion: user.tokenVersion, type: 'refresh' }, env.JWT_REFRESH_SECRET, { expiresIn: `${env.JWT_REFRESH_TTL_DAYS}d`, issuer: 'exam-portal-api', audience: 'exam-portal-client' });
}
export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'exam-portal-api', audience: 'exam-portal-client' });
}
export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, { issuer: 'exam-portal-api', audience: 'exam-portal-client' });
}
export const randomToken = () => crypto.randomBytes(32).toString('hex');
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
