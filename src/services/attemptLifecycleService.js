import Attempt from '../models/Attempt.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';
import AuditLog from '../models/AuditLog.js';

async function finalizeExpiredAttempt(id, now) {
 const locked=await Attempt.findOneAndUpdate({_id:id,status:'in_progress',expiresAt:{$lte:now}},{status:'evaluating'},{new:true});
 if(!locked)return;
 try {
  const exam=await Exam.findById(locked.exam),questions=await Question.find({_id:{$in:exam?.questionIds||[]}});
  if(!exam)throw new Error('Exam record missing');
  for(const q of questions){
   const answer=locked.answers.find(a=>String(a.question)===String(q._id));if(!answer)continue;
   if(['single','multiple'].includes(q.type)){
    const given=(Array.isArray(answer.response)?answer.response:[answer.response]).map(Number).sort((a,b)=>a-b),correct=q.correctOptions.map(Number).sort((a,b)=>a-b);
    const correctAnswer=given.length===correct.length&&given.every((v,i)=>v===correct[i]);
    answer.isCorrect=correctAnswer;answer.marksAwarded=correctAnswer?q.marks:(exam.negativeMarking?-q.negativeMarks:0);
   }
  }
  const pending=questions.some(q=>{if(q.type!=='descriptive')return false;const a=locked.answers.find(x=>String(x.question)===String(q._id));return a&&a.response!==undefined&&a.response!==null&&a.response!==''&&(a.marksAwarded===undefined||a.marksAwarded===null);});
  const score=locked.answers.reduce((n,a)=>n+(Number(a.marksAwarded)||0),0);
  locked.score=score;locked.percentage=exam.totalMarks?Math.max(0,score)/exam.totalMarks*100:0;locked.passed=score>=exam.passMarks;
  locked.status=exam.autoSubmit?(pending?'evaluating':'evaluated'):'expired';locked.submittedAt=now;await locked.save();
  await AuditLog.create({actor:null,actorEmail:'system',action:exam.autoSubmit?'ATTEMPT_AUTO_SUBMITTED':'ATTEMPT_EXPIRED',target:String(locked._id),result:'Success',metadata:{examId:String(exam._id),score}});
 } catch(error) {
  console.error('Unable to finalize expired attempt',String(id),error);
  await Attempt.updateOne({_id:id,status:'evaluating'},{$set:{status:'expired'}});
 }
}
export function startAttemptLifecycleWorker({intervalMs=15000}={}) {
 let running=false;
 const tick=async()=>{
  if(running)return;running=true;
  try{const due=await Attempt.find({status:'in_progress',expiresAt:{$lte:new Date()}}).select('_id').limit(250);for(const item of due)await finalizeExpiredAttempt(item._id,new Date());}
  catch(error){console.error('Attempt lifecycle worker failed',error);}finally{running=false;}
 };
 void tick();const timer=setInterval(tick,intervalMs);return()=>clearInterval(timer);
}
