import {env} from '../config/env.js';
import {ApiError} from '../utils/apiError.js';
const languageIds={c:50,cpp:54,java:62,python:71,javascript:63,go:60};
const statusMap={1:'queued',2:'compiling',3:'accepted',4:'wrong_answer',5:'time_limit_exceeded',6:'compilation_error',7:'runtime_error',8:'runtime_error',9:'runtime_error',10:'runtime_error',11:'runtime_error',12:'runtime_error',13:'internal_error',14:'internal_error'};
async function call(path,options={}) {
 const base=env.JUDGE0_URL.endsWith('/')?env.JUDGE0_URL:`${env.JUDGE0_URL}/`;
 const r=await fetch(new URL(path,base),{...options,headers:{'Content-Type':'application/json',[env.JUDGE0_AUTH_HEADER]:env.JUDGE0_API_KEY,...options.headers},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new ApiError(502,'Code execution provider request failed','JUDGE_PROVIDER_ERROR');return r.json();
}
export async function executeCode({language,sourceCode,stdin='',expectedOutput,timeLimit=2,memoryLimit=256}) {
 if(!env.JUDGE0_URL||!env.JUDGE0_API_KEY)throw new ApiError(503,'Code execution is not configured. Set JUDGE0_URL and JUDGE0_API_KEY.','JUDGE_NOT_CONFIGURED');
 const language_id=languageIds[String(language).toLowerCase()];if(!language_id)throw new ApiError(400,'Unsupported programming language','LANGUAGE_UNSUPPORTED');
 const created=await call('submissions?base64_encoded=false&wait=false',{method:'POST',body:JSON.stringify({language_id,source_code:sourceCode,stdin,expected_output:expectedOutput,cpu_time_limit:Math.min(Math.max(Number(timeLimit)||2,1),10),memory_limit:Math.min(Math.max(Number(memoryLimit)||256,64),1024)*1024})});
 if(!created.token)throw new ApiError(502,'Execution provider did not return a token','JUDGE_INVALID_RESPONSE');
 let result;
 for(let i=0;i<env.JUDGE0_MAX_POLL_ATTEMPTS;i++){await new Promise(r=>setTimeout(r,env.JUDGE0_POLL_INTERVAL_MS));result=await call(`submissions/${encodeURIComponent(created.token)}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status,time,memory`);if(result.status?.id>=3)break;}
 if(!result||result.status?.id<3)throw new ApiError(504,'Timed out waiting for the code execution provider','JUDGE_TIMEOUT');
 return {token:created.token,status:statusMap[result.status.id]||'internal_error',statusDescription:result.status.description||'Completed',stdout:result.stdout||'',stderr:result.stderr||result.compile_output||'',compileOutput:result.compile_output||'',time:result.time?Number(result.time):null,memory:result.memory?Number(result.memory):null};
}
export const supportedLanguages=Object.keys(languageIds);
