-- ============================================================================
-- StudentKit - Giai đoạn 6: Database Schema cho Tài khoản, Phân quyền & Kiểm duyệt
-- Hệ quản trị: PostgreSQL (Supabase)
-- Chạy script này sau 001, 002, 003, 004 trong Supabase SQL Editor.
-- ============================================================================

-- 1. Bổ sung cột password_hash (cho Auth tự quản hoặc đồng bộ Supabase Auth)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Seed thêm tài khoản Admin kiểm thử GĐ6
INSERT INTO users (id, email, full_name, role) VALUES
  ('33333333-3333-4333-8333-333333333333', 'admin.demo@studentkit.local', 'Quản trị viên Demo', 'admin')
ON CONFLICT (id) DO NOTHING;

-- 2. Bảng đóng góp nội dung & hàng đợi kiểm duyệt
CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id UUID NULL REFERENCES user_university_profiles(id) ON DELETE SET NULL,
  university_id TEXT NULL REFERENCES universities(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('material', 'activity', 'grade_scale')),
  title TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note TEXT NOT NULL DEFAULT '',
  reviewed_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_status
  ON submissions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_user
  ON submissions (user_id, created_at DESC);
