import User from '../models/User.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/apiError.js';
import {audit} from '../utils/audit.js';
import {createSession,rotateSession,revokeSessions,registerUser,createPasswordReset,resetPassword,clearRefreshCookie} from '../services/authService.js';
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
export const forgotPassword=asyncHandler(async(req,res)=>{
 const user=await User.findOne({email:String(req.body.email).toLowerCase()}).select('+passwordResetHash +passwordResetExpires');
 if(user){const token=await createPasswordReset(user);if(process.env.NODE_ENV!=='production')console.info(`DEV password reset token for ${user.email}: ${token}`);}
 res.json({success:true,message:'If an account exists for that address, reset instructions will be sent.'});
});
export const reset=asyncHandler(async(req,res)=>{await resetPassword(req.body.token,req.body.password);res.json({success:true,message:'Password reset successfully. Please sign in again.'});});
