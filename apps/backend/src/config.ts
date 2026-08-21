import 'dotenv/config';

import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:3000'),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
});

const parsedConfig = configSchema.parse(process.env);

if (Boolean(parsedConfig.SUPABASE_URL) !== Boolean(parsedConfig.SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured together.');
}

export const config = {
  port: parsedConfig.PORT,
  frontendOrigin: parsedConfig.FRONTEND_ORIGIN,
  supabaseUrl: parsedConfig.SUPABASE_URL,
  supabaseServiceRoleKey: parsedConfig.SUPABASE_SERVICE_ROLE_KEY,
  isSupabaseConfigured: Boolean(parsedConfig.SUPABASE_URL),
};
