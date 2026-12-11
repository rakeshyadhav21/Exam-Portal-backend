import Institution from '../models/Institution.js';
import Group from '../models/Group.js';
import User from '../models/User.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError,notFound} from '../utils/apiError.js';
import {audit} from '../utils/audit.js';
export const listInstitutions=asyncHandler(async(_req,res)=>{const rows=await Institution.find().sort({name:1});res.json({success:true,data:rows});});
export const createInstitution=asyncHandler(async(req,res)=>{
 const doc=await Institution.create({name:req.body.name,code:req.body.code,location:req.body.location,status:req.body.status||'active',createdBy:req.user._id});
 await audit(req,'INSTITUTION_CREATED',doc.id);res.status(201).json({success:true,data:doc});
});
export const updateInstitution=asyncHandler(async(req,res)=>{
 const doc=await Institution.findById(req.params.id);if(!doc)throw notFound('Institution not found');
 for(const k of ['name','code','location','status'])if(k in req.body)doc[k]=req.body[k];await doc.save();await audit(req,'INSTITUTION_UPDATED',doc.id);res.json({success:true,data:doc});
});
export const listGroups=asyncHandler(async(_req,res)=>{const rows=await Group.find().populate('institution','name code').populate('members','name email role').sort({name:1});res.json({success:true,data:rows});});
export const createGroup=asyncHandler(async(req,res)=>{
 const institution=req.body.institution||null;if(institution&&!await Institution.exists({_id:institution,status:'active'}))throw new ApiError(400,'Institution is invalid or inactive');
 const doc=await Group.create({name:req.body.name,institution,createdBy:req.user._id});await audit(req,'GROUP_CREATED',doc.id);res.status(201).json({success:true,data:doc});
});
export const updateGroup=asyncHandler(async(req,res)=>{
 const doc=await Group.findById(req.params.id);if(!doc)throw notFound('Group not found');
 if(req.body.name!==undefined)doc.name=req.body.name;
 if(req.body.institution!==undefined){if(req.body.institution&&!await Institution.exists({_id:req.body.institution,status:'active'}))throw new ApiError(400,'Institution is invalid or inactive');doc.institution=req.body.institution||null;}
 await doc.save();res.json({success:true,data:doc});
});
export const addGroupMembers=asyncHandler(async(req,res)=>{
 const doc=await Group.findById(req.params.id);if(!doc)throw notFound('Group not found');
 const ids=req.body.userIds;if(!Array.isArray(ids)||!ids.length||ids.length>500)throw new ApiError(400,'Provide between 1 and 500 user IDs');
 const filter={_id:{$in:ids},role:'student',isActive:true};if(doc.institution)filter.institution=doc.institution;
 const found=await User.find(filter);if(found.length!==ids.length)throw new ApiError(400,'One or more users are invalid or do not belong to this institution');
 doc.members=[...new Set([...doc.members.map(String),...ids.map(String)])];await doc.save();
 await User.updateMany({_id:{$in:ids}},{group:doc._id});res.json({success:true,data:{groupId:doc.id,added:ids.length}});
});
export const removeGroupMember=asyncHandler(async(req,res)=>{
 const doc=await Group.findById(req.params.id);if(!doc)throw notFound('Group not found');
 doc.members=doc.members.filter(x=>String(x)!==req.params.userId);await doc.save();await User.updateOne({_id:req.params.userId,group:doc._id},{$unset:{group:1}});
 res.json({success:true,data:{groupId:doc.id,removed:true}});
});
