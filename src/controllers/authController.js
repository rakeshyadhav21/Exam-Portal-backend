import User from '../models/User.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/apiError.js';
import {audit} from '../utils/audit.js';
import {createSession,rotateSession,revokeSessions,registerUser,createPasswordReset,resetPassword,clearRefreshCookie} from '../services/authService.js';
import {sendPasswordResetEmail} from '../services/emailService.js';
export const register=asyncHandler(async(req,res)=>{const user=await registerUser(req.body);await audit(req,'USER_REGISTERED',user.id,{role:user.role});res.status(201).json({success:true,user:user.toSafeJSON(),message:'Account created successfully'});});
export const login=asyncHandler(async(req,res)=>{
 const user=await User.findOne({email:String(req.body.email).toLowerCase()}).select('+password +tokenVersion');
 if(!user||!(await user.comparePassword(req.body.password))){await audit(req,'LOGIN_FAILED',req.body.email,{result:'Failed'});throw new ApiError(401,'Invalid email or password','INVALID_CREDENTIALS');}
 if(!user.isActive)throw new ApiError(403,'This account has been disabled','ACCOUNT_DISABLED');
 user.lastLoginAt=new Date();await user.save();const session=await createSession(user,res);await audit(req,'LOGIN_SUCCESS',user.id);res.json({success:true,...session});
});
export const refresh=asyncHandler(async(req,res)=>res.json({success:true,...await rotateSession(req.cookies.exam_refresh,res)}));
export const logout=asyncHandler(async(req,res)=>{await revokeSessions(req.user,res);res.json({success:true,message:'Signed out'});});
export const me=asyncHandler(async(req,res)=>res.json({success:true,user:req.user.toSafeJSON()}));
export const updateMe=asyncHandler(async(req,res)=>{
 for(const key of ['name','phone','avatar'])if(req.body[key]!==undefined)req.user[key]=req.body[key];
 if(req.body.preferences!==undefined){const prefs=req.body.preferences||{};if(prefs.theme!==undefined&&!['light','dark','system'].includes(prefs.theme))throw new ApiError(400,'Invalid theme preference');if(prefs.timezone!==undefined&&typeof prefs.timezone!=='string')throw new ApiError(400,'Invalid timezone');req.user.preferences={...req.user.preferences.toObject?.(),...prefs};}
 await req.user.save();await audit(req,'PROFILE_UPDATED',req.user.id);res.json({success:true,user:req.user.toSafeJSON()});
});
export const forgotPassword=asyncHandler(async(req,res)=>{
 const user=await User.findOne({email:String(req.body.email).toLowerCase()}).select('+passwordResetHash +passwordResetExpires');
 if(user){
  const token=await createPasswordReset(user);
  try{await sendPasswordResetEmail(user,token);}
  catch(error){console.error('Password reset email delivery failed:',error.message);if(process.env.NODE_ENV!=='production')console.info(`DEV password reset URL for ${user.email}: ${(process.env.PASSWORD_RESET_URL||'http://localhost:5173/reset-password')}?token=${token}`);}
 }
 res.json({success:true,message:'If an account exists for that address, reset instructions will be sent.'});
});
export const reset=asyncHandler(async(req,res)=>{await resetPassword(req.body.token,req.body.password);res.json({success:true,message:'Password reset successfully. Please sign in again.'});});
