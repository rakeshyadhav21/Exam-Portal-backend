import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  MONGODB_URI: z.string().min(1),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  COOKIE_SECURE: z.string().default('false'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),
  ALLOW_PUBLIC_EXAMINER_REGISTRATION: z.string().default('true'),
  BOOTSTRAP_ADMIN_EMAIL: z.string().optional().default(''),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.string().default('false'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  SMTP_FROM_EMAIL: z.string().optional().default(''),
  PASSWORD_RESET_URL: z.string().optional().default(''),
  JUDGE0_URL: z.string().optional().default(''),
  JUDGE0_API_KEY: z.string().optional().default(''),
  JUDGE0_AUTH_HEADER: z.string().default('X-Auth-Token'),
  JUDGE0_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1000),
  JUDGE0_MAX_POLL_ATTEMPTS: z.coerce.number().int().positive().default(20),
  MAX_CODE_BYTES: z.coerce.number().int().positive().default(50000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const cookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE === 'true' || isProduction,
  sameSite: env.COOKIE_SAME_SITE,
  path: '/',
};
