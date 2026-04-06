import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(8080),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  KASPERMOTION_APP_BASE_URL: z.string().url(),
  MENTION_POLL_INTERVAL_MS: z.coerce.number().default(20000),
  JOB_WORKER_INTERVAL_MS: z.coerce.number().default(10000),
  MAX_MENTIONS_PER_POLL: z.coerce.number().default(10),
  MAX_THREAD_POSTS: z.coerce.number().default(20),
  X_CLIENT_ID: z.string().min(1),
  X_CLIENT_SECRET: z.string().min(1),
  X_ACCESS_TOKEN: z.string().min(1),
  X_REFRESH_TOKEN: z.string().min(1),
  X_BOT_USERNAME: z.string().min(1),
  X_BOT_USER_ID: z.string().optional().default(''),
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().min(1),
  FIREBASE_PRIVATE_KEY: z.string().min(1),
});

export const env = envSchema.parse(process.env);
export const isProd = env.NODE_ENV === 'production';
