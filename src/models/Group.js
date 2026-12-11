import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,maxlength:180},
 institution:{type:mongoose.Schema.Types.ObjectId,ref:'Institution',default:null},
 members:[{type:mongoose.Schema.Types.ObjectId,ref:'User'}],
 exams:[{type:mongoose.Schema.Types.ObjectId,ref:'Exam'}],
 createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'}
},{timestamps:true});
schema.index({institution:1,name:1});
export default mongoose.model('Group',schema);
