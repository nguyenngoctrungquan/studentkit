-- ============================================================================
-- StudentKit - Giai đoạn 2: Database Schema cho Mô hình Hồ sơ trường
-- Hệ quản trị: PostgreSQL (Supabase)
-- Chạy toàn bộ script này trong Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Bảng danh sách trường đại học (dữ liệu dùng chung, dễ mở rộng thêm trường)
CREATE TABLE IF NOT EXISTS universities (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT NOT NULL,
  system_name TEXT NOT NULL,
  data_status TEXT NOT NULL DEFAULT 'DEMO',
  schedule_source_note TEXT NOT NULL DEFAULT '',
  search_keywords TEXT NOT NULL DEFAULT '',
  grade_scale_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  schedule_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bảng người dùng (GĐ2 seed sẵn 2 tài khoản test; GĐ6 sẽ nối Supabase Auth đầy đủ)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'moderator', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bảng hồ sơ trường của sinh viên
--    Mỗi user chỉ được có TỐI ĐA 1 hồ sơ có status = 'active' tại một thời điểm.
--    Khi chuyển trường, hồ sơ cũ chuyển thành 'archived', không xóa dữ liệu.
--    Không bắt buộc ngành học (ngành chỉ thiết lập ở Kho học tập - GĐ4).
CREATE TABLE IF NOT EXISTS user_university_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  university_id TEXT NOT NULL REFERENCES universities(id) ON DELETE RESTRICT,
  profile_name TEXT NOT NULL,
  student_code TEXT NULL,
  current_term_id UUID NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ràng buộc cấp Database: đảm bảo mỗi user chỉ có tối đa 1 hồ sơ Active
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_profile_per_user
  ON user_university_profiles (user_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_profiles_user_university
  ON user_university_profiles (user_id, university_id);

-- 4. Bảng học kỳ cá nhân gắn chặt với từng profile_id
CREATE TABLE IF NOT EXISTS academic_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, name)
);

-- Khóa ngoại trỏ current_term_id về academic_terms (SET NULL nếu xóa term)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_profile_current_term'
  ) THEN
    ALTER TABLE user_university_profiles
      ADD CONSTRAINT fk_profile_current_term
      FOREIGN KEY (current_term_id)
      REFERENCES academic_terms(id)
      ON DELETE SET NULL;
  END IF;
END $$;

-- ============================================================================
-- Seed dữ liệu khởi tạo (5 trường đại học & 2 tài khoản test GĐ2)
-- ============================================================================

INSERT INTO universities (
  id, code, name, short_name, city, system_name, data_status, schedule_source_note, search_keywords
) VALUES
  (
    'uit',
    'UIT',
    'Trường Đại học Công nghệ Thông tin - ĐHQG TP.HCM',
    'ĐH CNTT (UIT)',
    'TP. Hồ Chí Minh',
    'ĐHQG TP.HCM',
    'DEMO',
    'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    'uit cntt cong nghe thong tin dhqg hcm thu duc'
  ),
  (
    'hcmus',
    'HCMUS',
    'Trường Đại học Khoa học Tự nhiên - ĐHQG TP.HCM',
    'ĐH KHTN (HCMUS)',
    'TP. Hồ Chí Minh',
    'ĐHQG TP.HCM',
    'DEMO',
    'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    'hcmus khtn khoa hoc tu nhien dhqg hcm'
  ),
  (
    'hcmut',
    'HCMUT',
    'Trường Đại học Bách khoa - ĐHQG TP.HCM',
    'ĐH Bách khoa (HCMUT)',
    'TP. Hồ Chí Minh',
    'ĐHQG TP.HCM',
    'DEMO',
    'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    'hcmut bach khoa bk dhqg hcm'
  ),
  (
    'utc2',
    'UTC2',
    'Phân hiệu Trường Đại học Giao thông Vận tải tại TP.HCM',
    'ĐH GTVT Phân hiệu TP.HCM (UTC2)',
    'TP. Hồ Chí Minh',
    'Bộ GD&ĐT',
    'DEMO',
    'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    'utc2 gtvt giao thong van tai phan hieu thu duc'
  ),
  (
    'hcmute',
    'HCMUTE',
    'Trường Đại học Sư phạm Kỹ thuật TP.HCM',
    'ĐH SPKT TP.HCM (HCMUTE)',
    'TP. Hồ Chí Minh',
    'Bộ GD&ĐT',
    'DEMO',
    'Chưa kết nối cổng trường (sẽ thiết kế Adapter ở GĐ3)',
    'ute hcmute spkt su pham ky thuat thu duc'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, email, full_name, role) VALUES
  ('11111111-1111-4111-8111-111111111111', 'student1.demo@studentkit.local', 'Sinh viên Demo 1', 'student'),
  ('22222222-2222-4222-8222-222222222222', 'student2.demo@studentkit.local', 'Sinh viên Demo 2', 'student')
ON CONFLICT (id) DO NOTHING;
