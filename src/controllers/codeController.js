import Attempt from '../models/Attempt.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import Submission from '../models/Submission.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError,notFound,forbidden} from '../utils/apiError.js';
import {executeCode} from '../services/judgeService.js';
import {env} from '../config/env.js';
import {audit} from '../utils/audit.js';
const labels={accepted:'Accepted',wrong_answer:'Wrong Answer',compilation_error:'Compilation Error',runtime_error:'Runtime Error',time_limit_exceeded:'Time Limit Exceeded',queued:'Queued',compiling:'Compiling'};
async function validateRun(req){
 const language=req.body.language,sourceCode=req.body.sourceCode??req.body.code,attemptId=req.body.attemptId,questionId=req.body.questionId;
 if(typeof sourceCode!=='string'||!sourceCode.trim()||!language)throw new ApiError(400,'language and sourceCode/code are required');
 if(Buffer.byteLength(sourceCode,'utf8')>env.MAX_CODE_BYTES)throw new ApiError(413,'Source code is too large');
 let attempt,exam,question;
 if(attemptId){attempt=await Attempt.findById(attemptId);if(!attempt)throw notFound('Attempt not found');if(String(attempt.candidate)!==String(req.user._id))throw forbidden();if(attempt.status!=='in_progress'||Date.now()>attempt.expiresAt.getTime())throw new ApiError(409,'Attempt is no longer active');exam=await Exam.findById(attempt.exam);}
 if(questionId){question=await Question.findById(questionId);if(!question||question.type!=='coding')throw notFound('Coding question not found');if(attempt&&!exam.questionIds.some(id=>String(id)===String(question._id)))throw forbidden('Question is not part of this exam');}
 return {attempt,exam,question,language,sourceCode};
}
const summary=s=>({id:s.id||s._id,status:s.status,score:s.score,maxScore:s.maxScore,time:s.time,memory:s.memory,createdAt:s.createdAt});
export const runCode=asyncHandler(async(req,res)=>{const v=await validateRun(req);const r=await executeCode({language:v.language,sourceCode:v.sourceCode,stdin:req.body.stdin??req.body.input??'',timeLimit:req.body.timeLimit,memoryLimit:req.body.memoryLimit});res.json({success:true,data:{...r,statusLabel:labels[r.status]||r.status}});});
export const submitCode=asyncHandler(async(req,res)=>{
 const v=await validateRun(req);if(!v.question)throw new ApiError(400,'questionId is required');
 const key=req.get('Idempotency-Key')||req.body.idempotencyKey||'';
 if(key){const existing=await Submission.findOne({candidate:req.user._id,idempotencyKey:key});if(existing)return res.json({success:true,data:summary(existing)});}
 const cases=v.question.testCases||[];if(!cases.length)throw new ApiError(400,'No test cases configured');
 const sub=await Submission.create({attempt:v.attempt?._id,exam:v.exam?._id,question:v.question._id,candidate:req.user._id,language:v.language,sourceCode:v.sourceCode,status:'running',maxScore:v.question.marks,idempotencyKey:key||undefined});
 let points=0,totalTime=0,memory=0,final='accepted',compileOutput='';const results=[];
 try{
  for(const tc of cases){
   const r=await executeCode({language:v.language,sourceCode:v.sourceCode,stdin:tc.input,expectedOutput:tc.expectedOutput,timeLimit:req.body.timeLimit,memoryLimit:req.body.memoryLimit});
   totalTime+=r.time||0;memory=Math.max(memory,r.memory||0);compileOutput ||= r.compileOutput||'';
   const ok=r.status==='accepted',weight=tc.weight||1,totalWeight=cases.reduce((n,x)=>n+(x.weight||1),0),earned=ok?v.question.marks*weight/totalWeight:0;points+=earned;
   results.push({testCaseId:tc._id,status:r.status,time:r.time,memory:r.memory,stdout:tc.hidden?'':r.stdout,stderr:tc.hidden?'':r.stderr,points:earned});
   if(!ok)final=r.status==='compilation_error'?'compilation_error':r.status==='time_limit_exceeded'?'time_limit_exceeded':'wrong_answer';
  }
  sub.results=results;sub.score=Number(points.toFixed(2));sub.status=final;sub.time=totalTime;sub.memory=memory;sub.compileOutput=compileOutput;await sub.save();
  if(v.attempt){let answer=v.attempt.answers.find(x=>String(x.question)===String(v.question._id));if(!answer){v.attempt.answers.push({question:v.question._id,response:{submissionId:sub.id,language:v.language},version:0,savedAt:new Date()});answer=v.attempt.answers[v.attempt.answers.length-1];}answer.marksAwarded=sub.score;answer.isCorrect=sub.score>=v.question.marks;v.attempt.lastActivityAt=new Date();await v.attempt.save();}
 }catch(err){sub.status='internal_error';sub.compileOutput='Execution provider failed';await sub.save();throw err;}
 await audit(req,'CODE_SUBMITTED',sub.id,{questionId:v.question.id,status:sub.status});res.status(201).json({success:true,data:summary(sub)});
});
async function visibleSubmission(id,user){const s=await Submission.findById(id);if(!s)throw notFound('Submission not found');if(user.role!=='admin'&&String(s.candidate)!==String(user._id)){const e=s.exam?await Exam.findById(s.exam):null;if(!e||String(e.createdBy)!==String(user._id))throw forbidden();}return s;}
export const getSubmission=asyncHandler(async(req,res)=>{const s=await visibleSubmission(req.params.id,req.user);res.json({success:true,data:summary(s)});});
export const getSubmissionResults=asyncHandler(async(req,res)=>{const s=await visibleSubmission(req.params.id,req.user),q=await Question.findById(s.question);const results=s.results.flatMap((r,i)=>{const hidden=Boolean(q?.testCases?.id(r.testCaseId)?.hidden);if(hidden&&req.user.role==='student')return [];return [{status:r.status,time:r.time,memory:r.memory,stdout:r.stdout,stderr:r.stderr,points:r.points,testCaseIndex:i+1,hidden}];});res.json({success:true,data:{...summary(s),compileOutput:s.compileOutput,results}});});
