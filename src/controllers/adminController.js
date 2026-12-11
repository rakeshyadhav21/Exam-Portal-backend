import PlatformSetting from '../models/PlatformSetting.js';
import AuditLog from '../models/AuditLog.js';
import {asyncHandler} from '../utils/asyncHandler.js';
import {supportedLanguages} from '../services/judgeService.js';
export const getSettings=asyncHandler(async(_req,res)=>{const rows=await PlatformSetting.find();res.json({success:true,data:Object.fromEntries(rows.map(x=>[x.key,x.value]))});});
export const saveSettings=asyncHandler(async(req,res)=>{
 const allowed=['platform','languages','roles'],entries=Object.entries(req.body).filter(([k])=>allowed.includes(k));
 for(const [key,value] of entries)await PlatformSetting.findOneAndUpdate({key},{key,value,updatedBy:req.user._id},{upsert:true,new:true,setDefaultsOnInsert:true});
 res.json({success:true,data:Object.fromEntries(entries)});
});
export const getAuditLogs=asyncHandler(async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Number(req.query.limit)||50),f={};
 if(req.query.result)f.result=req.query.result;if(req.query.q)f.$or=[{actorEmail:new RegExp(String(req.query.q),'i')},{action:new RegExp(String(req.query.q),'i')},{target:new RegExp(String(req.query.q),'i')}];
 const [logs,total]=await Promise.all([AuditLog.find(f).sort({createdAt:-1}).skip((page-1)*limit).limit(limit),AuditLog.countDocuments(f)]);
 res.json({success:true,data:{logs,pagination:{total,page,limit}}});
});
export const systemHealth=asyncHandler(async(_req,res)=>res.json({success:true,data:{api:'healthy',database:'connected',codeExecutionConfigured:Boolean(process.env.JUDGE0_URL&&process.env.JUDGE0_API_KEY),supportedLanguages}}));
export const saveLanguageSettings=asyncHandler(async(req,res)=>{await PlatformSetting.findOneAndUpdate({key:'languages'},{key:'languages',value:req.body.languages,updatedBy:req.user._id},{upsert:true,new:true});res.json({success:true,data:{languages:req.body.languages}});});
