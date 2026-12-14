import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Khởi tạo Supabase client ở phía Backend (dùng service_role key để thao tác
 * an toàn sau khi middleware đã xác định đúng user_id).
 * Nếu chưa cấu hình .env, trả về null để hệ thống tự chuyển sang chế độ LOCAL_DEMO.
 */
export const supabaseAdmin = env.isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
