import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 attempt:{type:mongoose.Schema.Types.ObjectId,ref:'Attempt',required:true,index:true},
 exam:{type:mongoose.Schema.Types.ObjectId,ref:'Exam',required:true,index:true},
 candidate:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
 eventType:{type:String,required:true},
 payload:{type:mongoose.Schema.Types.Mixed,default:{}},
 occurredAt:{type:Date,default:Date.now}
},{timestamps:true});
schema.index({exam:1,occurredAt:-1});
export default mongoose.model('ExamEvent',schema);
