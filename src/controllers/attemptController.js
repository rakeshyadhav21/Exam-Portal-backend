import Attempt from '../models/Attempt.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import ExamEvent from '../models/ExamEvent.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError,notFound,forbidden} from '../utils/apiError.js';
import {audit} from '../utils/audit.js';
import {areResultsVisible} from '../utils/results.js';
const active=(a)=>{if(a.status!=='in_progress')throw new ApiError(409,'Attempt is not active','ATTEMPT_NOT_ACTIVE');if(Date.now()>a.expiresAt.getTime())throw new ApiError(409,'The exam deadline has passed','ATTEMPT_EXPIRED');};
function ensureAttemptAccess(a,user){
 if(user.role==='student'&&String(a.candidate)!==String(user._id))throw forbidden();
 if(user.role==='examiner'&&String(a.exam.createdBy)!==String(user._id))throw forbidden();
}
function hideUnreleasedResults(data,exam,user){
 if(user.role!=='student'||areResultsVisible(exam))return data;
 delete data.score;delete data.percentage;delete data.passed;
 for(const answer of data.answers||[]){delete answer.marksAwarded;delete answer.feedback;delete answer.isCorrect;}
 return data;
}
function optionIndex(question,value){
 const numeric=Number(value);
 if(Number.isInteger(numeric)&&numeric>=0&&numeric<question.options.length)return numeric;
 return question.options.findIndex(option=>String(option._id)===String(value));
}
export const getAttempt=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id).populate('exam').populate('answers.question','title type marks');
 if(!a)throw notFound('Attempt not found');ensureAttemptAccess(a,req.user);
 const questions=await Question.find({_id:{$in:a.exam.questionIds}}).select('-correctOptions -explanation -testCases');
 const data=hideUnreleasedResults({...a.toObject(),id:a.id,questions},a.exam,req.user);
 res.json({success:true,data});
});
export const getAttemptResults=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id).populate('exam');if(!a)throw notFound('Attempt not found');ensureAttemptAccess(a,req.user);
 if(req.user.role==='student'&&!areResultsVisible(a.exam))throw new ApiError(403,'Results have not been released yet','RESULTS_NOT_RELEASED');
 res.json({success:true,data:{attemptId:a.id,status:a.status,score:a.score,maxScore:a.maxScore,percentage:a.percentage,passed:a.passed,submittedAt:a.submittedAt,answers:a.answers.map(x=>({question:x.question,response:x.response,marksAwarded:x.marksAwarded,feedback:x.feedback,isCorrect:x.isCorrect}))}});
});
export const saveAnswer=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id);if(!a)throw notFound('Attempt not found');if(String(a.candidate)!==String(req.user._id))throw forbidden();active(a);
 const e=await Exam.findById(a.exam),q=await Question.findById(req.params.questionId);if(!e.questionIds.some(x=>String(x)===req.params.questionId))throw new ApiError(400,'Question is not part of this exam');
 let item=a.answers.find(x=>String(x.question)===req.params.questionId);
 if(item){if(req.body.version!==undefined&&Number(req.body.version)!==item.version)throw new ApiError(409,'Answer changed elsewhere; refresh','ANSWER_VERSION_CONFLICT');item.response=req.body.response;item.version++;item.savedAt=new Date();}
 else a.answers.push({question:req.params.questionId,response:req.body.response,version:0,savedAt:new Date()});
 if(q?.type==='descriptive'){const answer=a.answers.find(x=>String(x.question)===req.params.questionId);answer.marksAwarded=undefined;answer.feedback='';}
 a.lastActivityAt=new Date();await a.save();item=a.answers.find(x=>String(x.question)===req.params.questionId);res.json({success:true,data:{saved:true,version:item.version}});
});
export const submitAttempt=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id);if(!a)throw notFound('Attempt not found');if(String(a.candidate)!==String(req.user._id))throw forbidden();
 if(['submitted','evaluating','evaluated'].includes(a.status)){
  const e=await Exam.findById(a.exam),data={attemptId:a.id,status:a.status,submittedAt:a.submittedAt};
  if(areResultsVisible(e)){data.score=a.score;data.maxScore=a.maxScore;data.percentage=a.percentage;data.passed=a.passed;}
  return res.json({success:true,data});
 }
 active(a);const e=await Exam.findById(a.exam),qs=await Question.find({_id:{$in:e.questionIds}});
 for(const q of qs){
  const ans=a.answers.find(x=>String(x.question)===String(q._id));if(!ans)continue;
  if(['single','multiple'].includes(q.type)){
   const raw=Array.isArray(ans.response)?ans.response:[ans.response];
   const given=raw.map(value=>optionIndex(q,value)).sort((x,y)=>x-y);
   const correct=q.correctOptions.map(value=>optionIndex(q,value)).sort((x,y)=>x-y);
   const ok=given.length===correct.length&&given.every((v,i)=>v>=0&&v===correct[i]);
   ans.isCorrect=ok;ans.marksAwarded=ok?q.marks:(e.negativeMarking?-q.negativeMarks:0);
  }
 }
 const pending=qs.some(q=>{if(q.type!=='descriptive')return false;const ans=a.answers.find(x=>String(x.question)===String(q._id));return ans&&ans.response!==undefined&&ans.response!==null&&ans.response!==''&&(ans.marksAwarded===undefined||ans.marksAwarded===null);});
 const score=a.answers.reduce((n,ans)=>n+(Number(ans.marksAwarded)||0),0);
 a.score=score;a.percentage=e.totalMarks?Math.max(0,score)/e.totalMarks*100:0;a.passed=score>=e.passMarks;a.status=pending?'evaluating':'evaluated';a.submittedAt=new Date();a.submitKey=req.get('Idempotency-Key')||'';await a.save();
 await audit(req,'ATTEMPT_SUBMITTED',a.id,{examId:e.id,score,status:a.status});
 const data={attemptId:a.id,status:a.status,submittedAt:a.submittedAt};if(areResultsVisible(e)){data.score=a.score;data.maxScore=a.maxScore;data.percentage=a.percentage;data.passed=a.passed;}
 res.json({success:true,data});
});
export const addEvent=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id);if(!a)throw notFound('Attempt not found');if(String(a.candidate)!==String(req.user._id))throw forbidden();if(a.status!=='in_progress')throw new ApiError(409,'Attempt is not active');
 const allowed=['tab_hidden','tab_visible','fullscreen_exit','fullscreen_enter','copy','paste','window_blur','window_focus','heartbeat','network_offline','network_online'];if(!allowed.includes(req.body.eventType))throw new ApiError(400,'Unsupported event');
 const event=await ExamEvent.create({attempt:a._id,exam:a.exam,candidate:a.candidate,eventType:req.body.eventType,payload:req.body.payload||{}});
 if(['tab_hidden','fullscreen_exit','copy','paste'].includes(event.eventType))a.flags.push(event.eventType);a.lastActivityAt=new Date();await a.save();
 res.status(201).json({success:true,data:{id:event.id,recorded:true}});
});
export const listEvents=asyncHandler(async(req,res)=>{
 const a=await Attempt.findById(req.params.id);if(!a)throw notFound('Attempt not found');const e=await Exam.findById(a.exam);
 if(req.user.role!=='admin'&&String(a.candidate)!==String(req.user._id)&&String(e.createdBy)!==String(req.user._id))throw forbidden();
 res.json({success:true,data:await ExamEvent.find({attempt:a._id}).sort({occurredAt:1})});
});
