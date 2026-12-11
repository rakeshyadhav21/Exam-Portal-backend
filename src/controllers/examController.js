import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import Attempt from '../models/Attempt.js';
import User from '../models/User.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError,notFound,forbidden} from '../utils/apiError.js';
import {pagination,pageInfo} from '../utils/pagination.js';
import {audit} from '../utils/audit.js';
import {notifyUsers} from '../services/notificationService.js';
const canManage=(exam,user)=>user.role==='admin'||String(exam.createdBy)===String(user._id);
const assigned=(exam,user)=>exam.assignedCandidates.some(x=>String(x)===String(user._id))||(exam.institution&&String(exam.institution)===String(user.institution));
export const listExams=asyncHandler(async(req,res)=>{
 const {page,limit,skip}=pagination(req.query),filter={};
 if(req.user.role==='admin'){if(req.query.status)filter.status=req.query.status;}
 else if(req.user.role==='examiner'){filter.createdBy=req.user._id;if(req.query.status)filter.status=req.query.status;}
 else {const access=[{assignedCandidates:req.user._id}];if(req.user.institution)access.push({institution:req.user.institution});filter.$and=[{$or:[{status:'published'},{status:'scheduled'}]},{$or:access}];}
 const [items,total]=await Promise.all([Exam.find(filter).sort({createdAt:-1}).skip(skip).limit(limit).populate('createdBy','name email'),Exam.countDocuments(filter)]);
 res.json({success:true,data:{exams:items.map(e=>({...e.toObject(),id:e.id,candidateCount:e.assignedCandidates.length,questionCount:e.questionIds.length})),pagination:pageInfo(total,page,limit)}});
});
export const getExam=asyncHandler(async(req,res)=>{
 const exam=await Exam.findById(req.params.id);if(!exam)throw notFound('Exam not found');
 if(req.user.role==='student'&&(!['published','scheduled'].includes(exam.status)||!assigned(exam,req.user)))throw forbidden();
 if(req.user.role!=='student'&&!canManage(exam,req.user))throw forbidden();
 const data=exam.toObject();
 if(req.user.role==='student'){if(exam.status==='published'&&(!exam.startAt||exam.startAt<=Date.now()))data.questionIds=await Question.find({_id:{$in:exam.questionIds}}).select('-correctOptions -explanation -testCases');else data.questionIds=[];data.questionCount=exam.questionIds.length;}
 res.json({success:true,data:{...data,id:exam.id}});
});
export const createExam=asyncHandler(async(req,res)=>{const e=await Exam.create({...req.body,createdBy:req.user._id});await audit(req,'EXAM_CREATED',e.id);res.status(201).json({success:true,data:{...e.toObject(),id:e.id}});});
export const updateExam=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();if(e.status!=='draft')throw new ApiError(409,'Only draft exams can be edited','INVALID_STATE_TRANSITION');
 const keys=['title','description','duration','totalMarks','passMarks','attemptLimit','mode','resultRelease','startAt','endAt','autoSubmit','negativeMarking','shuffleQuestions','allowLateEntry','sections','questionIds','institution','group'];
 for(const k of keys)if(k in req.body)e[k]=req.body[k];await e.save();res.json({success:true,data:{...e.toObject(),id:e.id}});
});
export const publishExam=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();if(!['draft','scheduled'].includes(e.status))throw new ApiError(409,'Exam cannot be published from its current state','INVALID_STATE_TRANSITION');
 if(e.resultRelease==='scheduled'&&!e.endAt)throw new ApiError(400,'End date and time are required for scheduled result release');
 const ids=[...new Set([...(e.questionIds||[]).map(String),...(e.sections||[]).flatMap(s=>s.questions.map(String))])];if(!ids.length)throw new ApiError(400,'Add at least one question before publishing','EXAM_EMPTY');
 const qFilter={_id:{$in:ids}};if(req.user.role!=='admin')qFilter.createdBy=req.user._id;if((await Question.countDocuments(qFilter))!==ids.length)throw new ApiError(400,'One or more questions are missing or inaccessible','INVALID_QUESTIONS');
 e.questionIds=ids;e.status=e.startAt&&e.startAt>Date.now()?'scheduled':'published';e.publishedAt=new Date();await e.save();await audit(req,'EXAM_PUBLISHED',e.id);res.json({success:true,data:e});
});
export const assignCandidates=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();const ids=req.body.candidateIds||[];if(!ids.length)throw new ApiError(400,'Select candidates');
 const f={_id:{$in:ids},role:'student',isActive:true};if(e.institution)f.institution=e.institution;const users=await User.find(f);if(users.length!==ids.length)throw new ApiError(400,'One or more candidates are invalid or outside the institution');
 e.assignedCandidates=[...new Set([...e.assignedCandidates.map(String),...ids.map(String)])];await e.save();
 await notifyUsers(ids,{title:'New exam assigned',message:`${e.title} has been assigned to you.`,type:'info',link:'/student/exams'});
 res.json({success:true,data:{examId:e.id,assignedCount:ids.length}});
});
export const startAttempt=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e||!['published','scheduled'].includes(e.status))throw notFound('Published exam not found');if(!assigned(e,req.user))throw forbidden('Exam is not assigned to you');
 const now=new Date();if(e.startAt&&now<e.startAt)throw new ApiError(403,'Exam has not started','EXAM_NOT_STARTED');if(e.endAt&&now>e.endAt)throw new ApiError(403,'Exam window has closed','EXAM_CLOSED');if(e.status==='scheduled'){e.status='published';await e.save();}
 if(await Attempt.countDocuments({exam:e._id,candidate:req.user._id})>=e.attemptLimit)throw new ApiError(409,'Attempt limit reached','ATTEMPT_LIMIT_REACHED');
 const expire=new Date(Math.min(now.getTime()+e.duration*60000,e.endAt?.getTime()||Number.MAX_SAFE_INTEGER));
 const a=await Attempt.create({exam:e._id,candidate:req.user._id,status:'in_progress',startedAt:now,expiresAt:expire,durationSeconds:Math.floor((expire-now)/1000),maxScore:e.totalMarks,lastActivityAt:now,ipAddress:req.ip,userAgent:req.get('user-agent')});
 await audit(req,'ATTEMPT_STARTED',a.id,{examId:e.id});const qs=await Question.find({_id:{$in:e.questionIds}}).select('-correctOptions -explanation -testCases');res.status(201).json({success:true,data:{attemptId:a.id,attempt:a,expiresAt:expire,questions:qs}});
});
export const getMonitoring=asyncHandler(async(req,res)=>{const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();const rows=await Attempt.find({exam:e._id}).populate('candidate','name email candidateId').sort({lastActivityAt:-1});res.json({success:true,data:rows});});
export const getGradingQueue=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();
 const attempts=await Attempt.find({exam:e._id,status:{$in:['submitted','evaluating']}}).populate('candidate','name email candidateId');
 const questions=await Question.find({_id:{$in:e.questionIds},type:'descriptive'}),entries=[];
 for(const a of attempts)for(const q of questions){const answer=a.answers.find(x=>String(x.question)===String(q._id));if(answer&&answer.response!==undefined&&(answer.marksAwarded===undefined||answer.marksAwarded===null))entries.push({attemptId:a.id,questionId:q.id,candidate:a.candidate,question:q.title,statement:q.statement,answer:answer.response,maxMarks:q.marks});}
 res.json({success:true,data:entries});
});
export const releaseResults=asyncHandler(async(req,res)=>{const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(!canManage(e,req.user))throw forbidden();e.resultsPublished=true;await e.save();
 const candidates=await Attempt.distinct('candidate',{exam:e._id,status:{$in:['submitted','evaluating','evaluated','expired']}});
 await notifyUsers(candidates,{title:'Exam results are available',message:`Results for ${e.title} have been released.`,type:'success',link:'/student/history'});
 await audit(req,'EXAM_RESULTS_RELEASED',e.id);res.json({success:true,data:{examId:e.id,resultsPublished:true}});});
