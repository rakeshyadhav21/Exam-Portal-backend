import Exam from '../models/Exam.js';
import Attempt from '../models/Attempt.js';
import User from '../models/User.js';
import Submission from '../models/Submission.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {forbidden,notFound} from '../utils/apiError.js';
import {areResultsVisible} from '../utils/results.js';
const toCsv=rows=>[Object.keys(rows[0]||{message:''}).join(','),...rows.map(r=>Object.values(r).map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(','))].join('\n');
export const studentAnalytics=asyncHandler(async(req,res)=>{
 const [allAttempts,subs]=await Promise.all([Attempt.find({candidate:req.user._id,status:{$in:['submitted','evaluating','evaluated','expired']}}).populate('exam'),Submission.find({candidate:req.user._id})]);
 const attempts=allAttempts.filter(a=>areResultsVisible(a.exam));
 res.json({success:true,data:{totalAttempts:allAttempts.length,resultsAvailable:attempts.length,averageScore:attempts.length?attempts.reduce((n,a)=>n+(a.percentage||0),0)/attempts.length:0,passed:attempts.filter(a=>a.passed).length,submissions:subs.length,attempts}});
});
export const examAnalytics=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(req.user.role!=='admin'&&String(e.createdBy)!==String(req.user._id))throw forbidden();
 const attempts=await Attempt.find({exam:e._id}).populate('candidate','name email candidateId'),graded=attempts.filter(a=>a.score!==undefined);
 res.json({success:true,data:{exam:e,registered:e.assignedCandidates.length,attempts:attempts.length,completed:attempts.filter(a=>['submitted','evaluating','evaluated','expired'].includes(a.status)).length,averageScore:graded.length?graded.reduce((n,a)=>n+a.score,0)/graded.length:0,passCount:attempts.filter(a=>a.passed).length,attempts}});
});
export const adminAnalytics=asyncHandler(async(_req,res)=>{const [users,exams,attempts,submissions]=await Promise.all([User.countDocuments(),Exam.countDocuments(),Attempt.countDocuments(),Submission.countDocuments()]);res.json({success:true,data:{users,exams,attempts,submissions}});});
export const exportExamCsv=asyncHandler(async(req,res)=>{
 const e=await Exam.findById(req.params.id);if(!e)throw notFound('Exam not found');if(req.user.role!=='admin'&&String(e.createdBy)!==String(req.user._id))throw forbidden();
 const attempts=await Attempt.find({exam:e._id}).populate('candidate','name email candidateId');
 const rows=attempts.map(a=>({candidate:a.candidate?.name,email:a.candidate?.email,candidateId:a.candidate?.candidateId,status:a.status,score:a.score??'',maxScore:a.maxScore,percentage:a.percentage??'',passed:a.passed??'',submittedAt:a.submittedAt?.toISOString()||''}));
 res.type('text/csv').attachment(`exam-${e.id}-results.csv`).send(toCsv(rows));
});
