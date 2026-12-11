import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,maxlength:180},
 code:{type:String,trim:true,uppercase:true,unique:true,sparse:true},
 location:{type:String,default:''},
 status:{type:String,enum:['active','inactive'],default:'active'},
 createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'}
},{timestamps:true});
export default mongoose.model('Institution',schema);
