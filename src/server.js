import app from './app.js';
import mongoose from 'mongoose';
import {connectDB} from './config/db.js';
import {env} from './config/env.js';
import User from './models/User.js';
import {startAttemptLifecycleWorker} from './services/attemptLifecycleService.js';
await connectDB();
if(env.BOOTSTRAP_ADMIN_EMAIL&&env.BOOTSTRAP_ADMIN_PASSWORD&&!(await User.exists({role:'admin'}))){
 await User.create({name:'Platform Administrator',email:env.BOOTSTRAP_ADMIN_EMAIL,password:env.BOOTSTRAP_ADMIN_PASSWORD,role:'admin',emailVerified:true});
 console.log('Bootstrap administrator created; remove bootstrap credentials from the environment.');
}
const stopLifecycleWorker=startAttemptLifecycleWorker();
const server=app.listen(env.PORT,()=>console.log(`Exam Portal API listening on port ${env.PORT}`));
const shutdown=signal=>{
 console.log(`${signal}: graceful shutdown`);stopLifecycleWorker();
 server.close(async()=>{await mongoose.disconnect();process.exit(0);});
 setTimeout(()=>process.exit(1),10000).unref();
};
process.on('SIGTERM',()=>shutdown('SIGTERM'));process.on('SIGINT',()=>shutdown('SIGINT'));
