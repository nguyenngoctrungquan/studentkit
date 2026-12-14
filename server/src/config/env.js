import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const authSecret =
  (process.env.AUTH_SECRET || '').trim() ||
  'studentkit-dev-only-secret-change-in-production';

export const env = {
  port: Number(process.env.PORT) || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  supabaseUrl,
  supabaseServiceRoleKey,
  authSecret,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseServiceRoleKey),
};
