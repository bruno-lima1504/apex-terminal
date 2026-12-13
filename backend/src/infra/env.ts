import 'dotenv/config';
import { z } from 'zod';

/** Environment variables, validated once at startup so misconfiguration fails fast. */
const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default('1h'),
  PORT: z.coerce.number().default(3333),
});

export const env = envSchema.parse(process.env);
