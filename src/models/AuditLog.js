import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 actor:{type:mongoose.Schema.Types.ObjectId,ref:'User',default:null},
 actorEmail:{type:String,default:'system'},
 action:{type:String,required:true,index:true},
 target:{type:String,default:''},
 ip:{type:String,default:''},
 userAgent:{type:String,default:''},
 result:{type:String,enum:['Success','Failed'],default:'Success'},
 metadata:{type:mongoose.Schema.Types.Mixed,default:{}}
},{timestamps:true,versionKey:false});
schema.index({createdAt:-1});
export default mongoose.model('AuditLog',schema);
