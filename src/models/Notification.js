import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
 title:{type:String,required:true,trim:true,maxlength:180},
 message:{type:String,default:'',maxlength:5000},
 type:{type:String,enum:['info','success','warning','error'],default:'info'},
 readAt:Date,link:{type:String,default:''}
},{timestamps:true});
schema.index({user:1,createdAt:-1});
export default mongoose.model('Notification',schema);
