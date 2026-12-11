import rateLimit from 'express-rate-limit';
export const authLimiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{success:false,code:'RATE_LIMITED',message:'Too many authentication attempts. Try later.'}});
export const codeLimiter=rateLimit({windowMs:60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{success:false,code:'RATE_LIMITED',message:'Execution rate limit reached.'}});
