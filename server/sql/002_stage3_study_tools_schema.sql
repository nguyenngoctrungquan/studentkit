-- ============================================================================
-- StudentKit - Giai đoạn 3: Database Schema cho Công cụ học tập (GPA & TKB)
-- Hệ quản trị: PostgreSQL (Supabase)
-- Chạy script này sau 001_stage2_profiles_schema.sql trong Supabase SQL Editor.
-- ============================================================================

-- 1. Bảng điểm môn học của từng hồ sơ trường (gắn chặt profile_id)
CREATE TABLE IF NOT EXISTS user_grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  term_name TEXT NOT NULL DEFAULT 'Chưa phân học kỳ',
  course_code TEXT NOT NULL,
  course_name TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0 AND credits <= 30),
  score_10 NUMERIC(4,2) NOT NULL CHECK (score_10 >= 0 AND score_10 <= 10),
  score_4 NUMERIC(3,2) NOT NULL CHECK (score_4 >= 0 AND score_4 <= 4),
  letter_grade TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_grades_profile
  ON user_grades (profile_id, term_name);

-- 2. Nhật ký đồng bộ thời khóa biểu (KHÔNG lưu MSSV hay dữ liệu nhạy cảm)
CREATE TABLE IF NOT EXISTS schedule_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  university_id TEXT NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
  source_type TEXT NOT NULL CHECK (source_type IN ('demo_mssv', 'file_upload', 'official_api')),
  file_format TEXT NULL CHECK (file_format IN ('csv', 'xlsx', 'pdf')),
  status TEXT NOT NULL CHECK (status IN ('success', 'blocked_auth', 'error')),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  connection_note TEXT NOT NULL,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedule_sync_logs_profile
  ON schedule_sync_logs (profile_id, synced_at DESC);

-- 3. Bảng thời khóa biểu cá nhân (tách dữ liệu gốc và tùy chỉnh cá nhân)
CREATE TABLE IF NOT EXISTS schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  external_key TEXT NOT NULL,
  course_code TEXT NOT NULL,
  course_name TEXT NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 2 AND day_of_week <= 8),
  start_period INTEGER NULL,
  end_period INTEGER NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  room TEXT NOT NULL DEFAULT 'Chưa rõ',
  lecturer TEXT NOT NULL DEFAULT '',
  start_date DATE NULL,
  end_date DATE NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('demo_mssv', 'file_upload', 'official_api')),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  custom_note TEXT NOT NULL DEFAULT '',
  custom_overrides JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, external_key)
);

CREATE INDEX IF NOT EXISTS idx_schedules_profile
  ON schedules (profile_id);
