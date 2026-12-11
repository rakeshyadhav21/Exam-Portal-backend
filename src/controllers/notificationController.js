import Notification from '../models/Notification.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {notFound} from '../utils/apiError.js';
export const listNotifications=asyncHandler(async(req,res)=>res.json({success:true,data:await Notification.find({user:req.user._id}).sort({createdAt:-1}).limit(100)}));
export const markRead=asyncHandler(async(req,res)=>{const n=await Notification.findOneAndUpdate({_id:req.params.id,user:req.user._id},{readAt:new Date()},{new:true});if(!n)throw notFound('Notification not found');res.json({success:true,data:n});});
export const markAllRead=asyncHandler(async(req,res)=>{const r=await Notification.updateMany({user:req.user._id,readAt:null},{readAt:new Date()});res.json({success:true,data:{modified:r.modifiedCount}});});
