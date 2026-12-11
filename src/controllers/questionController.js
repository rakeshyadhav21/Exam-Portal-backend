import Question from '../models/Question.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {notFound,forbidden,ApiError} from '../utils/apiError.js';
import {pagination,pageInfo} from '../utils/pagination.js';
const owns=(q,u)=>u.role==='admin'||String(q.createdBy)===String(u._id);
export const listQuestions=asyncHandler(async(req,res)=>{
 const {page,limit,skip}=pagination(req.query),f=req.user.role==='admin'?{}:{createdBy:req.user._id};
 if(req.query.type)f.type=req.query.type;if(req.query.difficulty)f.difficulty=req.query.difficulty;if(req.query.q)f.$text={$search:String(req.query.q).slice(0,100)};
 const [items,total]=await Promise.all([Question.find(f).sort({updatedAt:-1}).skip(skip).limit(limit),Question.countDocuments(f)]);
 res.json({success:true,data:{questions:items.map(q=>({...q.toObject(),id:q.id,status:q.status==='draft'?'Draft':'Published',topic:q.topic||q.tags?.[0]||''})),pagination:pageInfo(total,page,limit)}});
});
export const getQuestion=asyncHandler(async(req,res)=>{const q=await Question.findById(req.params.id);if(!q)throw notFound('Question not found');if(!owns(q,req.user))throw forbidden();res.json({success:true,data:q});});
export const createQuestion=asyncHandler(async(req,res)=>{const body={...req.body,createdBy:req.user._id};if(typeof body.tags==='string')body.tags=body.tags.split(',').map(x=>x.trim()).filter(Boolean);const q=await Question.create(body);res.status(201).json({success:true,data:{...q.toObject(),id:q.id}});});
export const updateQuestion=asyncHandler(async(req,res)=>{
 const q=await Question.findById(req.params.id);if(!q)throw notFound('Question not found');if(!owns(q,req.user))throw forbidden();
 const keys=['title','statement','type','marks','negativeMarks','difficulty','tags','topic','options','correctOptions','explanation','starterCode','constraints','inputFormat','outputFormat','samples','status'];
 for(const k of keys)if(k in req.body)q[k]=req.body[k];if(typeof q.tags==='string')q.tags=q.tags.split(',').map(x=>x.trim()).filter(Boolean);await q.save();res.json({success:true,data:q});
});
export const importQuestions=asyncHandler(async(req,res)=>{const list=req.body.questions;if(!Array.isArray(list)||!list.length||list.length>200)throw new ApiError(400,'Provide 1 to 200 questions');const rows=await Question.insertMany(list.map(q=>({...q,createdBy:req.user._id})));res.status(201).json({success:true,data:{imported:rows.length,questions:rows}});});
export const getTestCases=asyncHandler(async(req,res)=>{const q=await Question.findById(req.params.id);if(!q)throw notFound('Question not found');if(!owns(q,req.user))throw forbidden();res.json({success:true,data:{testCases:q.testCases.map(t=>({...t.toObject(),id:t.id,visibility:t.hidden?'hidden':'public'}))}});});
export const saveTestCases=asyncHandler(async(req,res)=>{
 const q=await Question.findById(req.params.id);if(!q)throw notFound('Question not found');if(!owns(q,req.user))throw forbidden();if(q.type!=='coding')throw new ApiError(400,'Test cases are only for coding questions');
 if(!Array.isArray(req.body.testCases)||req.body.testCases.length>500)throw new ApiError(400,'Invalid test case list');
 q.testCases=req.body.testCases.map(t=>({input:String(t.input??''),expectedOutput:String(t.expectedOutput??''),weight:Math.max(0,Number(t.weight)||1),hidden:t.hidden??t.visibility==='hidden',isSample:t.isSample??t.visibility!=='hidden'}));
 if(q.testCases.some(t=>!t.expectedOutput.trim()))throw new ApiError(400,'Every test case needs an expected output');
 await q.save();res.json({success:true,data:{saved:q.testCases.length}});
});
