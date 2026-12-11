import crypto from 'node:crypto';
import User from '../models/User.js';
import { env, cookieOptions } from '../config/env.js';
import { randomToken, hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/tokens.js';
import { ApiError } from '../utils/apiError.js';
const COOKIE='exam_refresh';
export const setRefreshCookie=(res,token)=>res.cookie(COOKIE,token,{...cookieOptions,maxAge:env.JWT_REFRESH_TTL_DAYS*86400000});
export const clearRefreshCookie=(res)=>res.clearCookie(COOKIE,cookieOptions);
async function rotateIn(user){
 const tokenId=crypto.randomUUID(),token=signRefreshToken(user,tokenId);
 user.refreshTokens.push({tokenHash:hashToken(token),tokenId,expiresAt:new Date(Date.now()+env.JWT_REFRESH_TTL_DAYS*86400000)});
 await user.save();return token;
}
export async function createSession(user,res){setRefreshCookie(res,await rotateIn(user));return {accessToken:signAccessToken(user),user:user.toSafeJSON()};}
export async function rotateSession(token,res){
 if(!token)throw new ApiError(401,'Refresh session missing','REFRESH_MISSING');
 let payload;try{payload=verifyRefreshToken(token);}catch{clearRefreshCookie(res);throw new ApiError(401,'Refresh session expired','REFRESH_EXPIRED');}
 const user=await User.findById(payload.sub).select('+tokenVersion');
 if(!user||!user.isActive||user.tokenVersion!==payload.tokenVersion){clearRefreshCookie(res);throw new ApiError(401,'Session is no longer valid','SESSION_REVOKED');}
 const oldHash=hashToken(token),stored=user.refreshTokens.find(t=>t.tokenHash===oldHash&&t.tokenId===payload.jti&&t.expiresAt>Date.now());
 if(!stored){user.refreshTokens=[];user.tokenVersion++;await user.save();clearRefreshCookie(res);throw new ApiError(401,'Refresh token reuse detected; sign in again','REFRESH_REUSE');}
 user.refreshTokens=user.refreshTokens.filter(t=>t.tokenHash!==oldHash);
 setRefreshCookie(res,await rotateIn(user));return {accessToken:signAccessToken(user),user:user.toSafeJSON()};
}
export async function revokeSessions(user,res){user.refreshTokens=[];user.tokenVersion++;await user.save();clearRefreshCookie(res);}
export async function createPasswordReset(user){const token=randomToken();user.passwordResetHash=hashToken(token);user.passwordResetExpires=new Date(Date.now()+1800000);await user.save();return token;}
export async function resetPassword(token,password){
 const user=await User.findOne({passwordResetHash:hashToken(token),passwordResetExpires:{$gt:new Date()}}).select('+passwordResetHash +passwordResetExpires +tokenVersion');
 if(!user)throw new ApiError(400,'Reset token is invalid or expired','RESET_TOKEN_INVALID');
 user.password=password;user.passwordResetHash=undefined;user.passwordResetExpires=undefined;user.refreshTokens=[];user.tokenVersion++;await user.save();return user;
}
export async function registerUser({name,email,password,role}) {
 if(!['student','examiner'].includes(role))throw new ApiError(400,'Invalid account role','INVALID_ROLE');
 if(role==='examiner'&&env.ALLOW_PUBLIC_EXAMINER_REGISTRATION!=='true')throw new ApiError(403,'Examiner registration is disabled','REGISTRATION_DISABLED');
 return User.create({name,email,password,role});
}
