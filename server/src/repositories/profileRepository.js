import { env } from '../config/env.js';
import { localDemoRepository } from './localDemoRepository.js';
import { supabaseProfileRepository } from './supabaseProfileRepository.js';

/**
 * Chọn Repository dựa trên biến môi trường .env.
 * - Có SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY -> kết nối Supabase PostgreSQL thật.
 * - Chưa có -> chạy Local JSON DEMO và trả rõ trạng thái trên API/UI.
 */
export const profileRepository = env.isSupabaseConfigured
  ? supabaseProfileRepository
  : localDemoRepository;
