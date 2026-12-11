import bcrypt from 'bcryptjs';
import {env} from '../config/env.js';
import User from '../models/User.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {notFound,ApiError} from '../utils/apiError.js';
import {pagination,pageInfo} from '../utils/pagination.js';
import {audit} from '../utils/audit.js';
export const listUsers=asyncHandler(async(req,res)=>{
 const {page,limit,skip}=pagination(req.query),f={};
 if(req.query.role)f.role=req.query.role;if(req.query.status==='active')f.isActive=true;if(req.query.status==='inactive')f.isActive=false;
 if(req.query.q){const q=String(req.query.q).slice(0,100).replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');f.$or=[{name:new RegExp(q,'i')},{email:new RegExp(q,'i')}];}
 const [users,total]=await Promise.all([User.find(f).sort({createdAt:-1}).skip(skip).limit(limit),User.countDocuments(f)]);
 res.json({success:true,data:{users:users.map(u=>u.toSafeJSON()),pagination:pageInfo(total,page,limit)}});
});
export const createUser=asyncHandler(async(req,res)=>{
 const role=req.body.role||'student';if(!['student','examiner'].includes(role))throw new ApiError(400,'Admin-created accounts must be student or examiner');
 const user=await User.create({name:req.body.name,email:req.body.email,password:req.body.password,role,institution:req.body.institution||null,candidateId:req.body.candidateId||''});
 await audit(req,'USER_CREATED',user.id,{role});res.status(201).json({success:true,data:user.toSafeJSON()});
});
export const getUser=asyncHandler(async(req,res)=>{const u=await User.findById(req.params.id);if(!u)throw notFound('User not found');res.json({success:true,data:u.toSafeJSON()});});
export const updateUser=asyncHandler(async(req,res)=>{
 const u=await User.findById(req.params.id);if(!u)throw notFound('User not found');
 for(const k of ['name','phone','avatar','institution','group','candidateId'])if(k in req.body)u[k]=req.body[k];
 if(req.body.role&&['student','examiner'].includes(req.body.role))u.role=req.body.role;
 await u.save();await audit(req,'USER_UPDATED',u.id);res.json({success:true,data:u.toSafeJSON()});
});
export const setUserStatus=asyncHandler(async(req,res)=>{
 if(!['active','inactive'].includes(req.body.status))throw new ApiError(400,'status must be active or inactive');
 const u=await User.findById(req.params.id);if(!u)throw notFound('User not found');u.isActive=req.body.status==='active';
 if(!u.isActive){u.refreshTokens=[];u.tokenVersion++;}await u.save();await audit(req,'USER_STATUS_CHANGED',u.id,{status:req.body.status});res.json({success:true,data:u.toSafeJSON()});
});
export const importUsers=asyncHandler(async(req,res)=>{
 const rows=req.body.users;if(!Array.isArray(rows)||!rows.length||rows.length>500)throw new ApiError(400,'Provide between 1 and 500 users');
 const hashed=await Promise.all(rows.map(async u=>{
  if(!u.name||!u.email||typeof u.password!=='string'||u.password.length<8)throw new ApiError(400,'Each user needs a name, valid email and password of at least 8 characters');
  return {name:u.name,email:String(u.email).toLowerCase(),password:await bcrypt.hash(u.password,env.BCRYPT_ROUNDS),role:['student','examiner'].includes(u.role)?u.role:'student',candidateId:u.candidateId||''};
 }));
 const created=await User.insertMany(hashed,{ordered:false});res.status(201).json({success:true,data:{imported:created.length}});
});
