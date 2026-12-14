-- ============================================================================
-- StudentKit - Giai đoạn 5: Database Schema cho Điểm rèn luyện
-- Hệ quản trị: PostgreSQL (Supabase)
-- Chạy script này sau 001, 002, 003 trong Supabase SQL Editor.
-- ============================================================================

-- 1. Danh sách hoạt động rèn luyện (dữ liệu dùng chung, gắn theo trường hoặc chung nhiều trường)
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  university_id TEXT NULL REFERENCES universities(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  term_name TEXT NOT NULL DEFAULT 'Học kỳ 1 (2026 - 2027)',
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  expected_points INTEGER NOT NULL DEFAULT 0 CHECK (expected_points >= 0),
  official_source_label TEXT NOT NULL DEFAULT 'Chưa kết nối nguồn chính thức',
  official_source_url TEXT NULL,
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activities_uni_time
  ON activities (university_id, start_at);

-- 2. Theo dõi hoạt động cá nhân gắn chặt với profile_id
--    Không tự cộng official_points chỉ dựa vào participation_status = 'participated'.
CREATE TABLE IF NOT EXISTS activity_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  term_name TEXT NOT NULL DEFAULT 'Học kỳ 1 (2026 - 2027)',
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  participation_status TEXT NOT NULL DEFAULT 'none'
    CHECK (participation_status IN ('none', 'registered', 'participated')),
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending_review', 'confirmed')),
  official_points INTEGER NULL CHECK (official_points >= 0),
  note TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, activity_id)
);

CREATE INDEX IF NOT EXISTS idx_activity_records_profile
  ON activity_records (profile_id, term_name);

-- 3. Minh chứng hoạt động gắn với activity_record_id và profile_id
CREATE TABLE IF NOT EXISTS activity_evidences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_record_id UUID NOT NULL REFERENCES activity_records(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  storage_path TEXT NULL,
  note TEXT NOT NULL DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_evidences_record
  ON activity_evidences (activity_record_id, profile_id);

-- ============================================================================
-- Seed hoạt động mẫu DEMO cho 5 trường + hoạt động chung
-- ============================================================================
INSERT INTO activities (
  id, university_id, title, category, description, term_name, start_at, end_at,
  location, expected_points, official_source_label, official_source_url, is_official, is_demo
) VALUES
  (
    'act-uit-career-2026', 'uit',
    'Ngày hội Việc làm & Kết nối Doanh nghiệp UIT (DEMO)',
    'Học thuật',
    'Giao lưu cùng doanh nghiệp CNTT, phỏng vấn thử và tìm hiểu lộ trình thực tập.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-15T08:00:00+07:00', '2026-12-15T16:30:00+07:00',
    'Sân trường UIT (DEMO)', 5, 'Nguồn mẫu DEMO (Chưa nối CTSV UIT)', NULL, FALSE, TRUE
  ),
  (
    'act-uit-research-2026', 'uit',
    'Hội thảo Kỹ năng Nghiên cứu Khoa học Sinh viên UIT (DEMO)',
    'Nghiên cứu',
    'Hướng dẫn tìm đề tài, đọc bài báo khoa học và viết báo cáo NCKH.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-22T14:00:00+07:00', '2026-12-22T17:00:00+07:00',
    'Hội trường E - UIT (DEMO)', 4, 'Nguồn mẫu DEMO (Chưa nối Đoàn-Hội UIT)', NULL, FALSE, TRUE
  ),
  (
    'act-hcmus-alg-2026', 'hcmus',
    'Seminar Thuật toán và Lập trình thi đấu HCMUS (DEMO)',
    'Học thuật',
    'Chia sẻ kinh nghiệm giải bài toán thuật toán và chuẩn bị kỳ thi ICPC.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-18T08:30:00+07:00', '2026-12-18T11:30:00+07:00',
    'Giảng đường 1 - Cơ sở Nguyễn Văn Cừ (DEMO)', 5, 'Nguồn mẫu DEMO (Chưa nối CTSV HCMUS)', NULL, FALSE, TRUE
  ),
  (
    'act-hcmut-tech-2026', 'hcmut',
    'Triển lãm Dự án Kỹ thuật Bách khoa (DEMO)',
    'Nghiên cứu',
    'Trưng bày sản phẩm kỹ thuật, IoT và robot do sinh viên thực hiện.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-20T08:00:00+07:00', '2026-12-20T15:00:00+07:00',
    'Hội trường A5 - HCMUT (DEMO)', 5, 'Nguồn mẫu DEMO (Chưa nối CTSV HCMUT)', NULL, FALSE, TRUE
  ),
  (
    'act-utc2-safety-2026', 'utc2',
    'Tuyên truyền Văn hóa Giao thông & Kỹ năng Sinh viên UTC2 (DEMO)',
    'Kỹ năng',
    'Chuyên đề kỹ năng mềm và an toàn giao thông cho sinh viên năm nhất, năm hai.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-21T13:30:00+07:00', '2026-12-21T16:30:00+07:00',
    'Hội trường C1 - UTC2 (DEMO)', 4, 'Nguồn mẫu DEMO (Chưa nối CTSV UTC2)', NULL, FALSE, TRUE
  ),
  (
    'act-hcmute-skill-2026', 'hcmute',
    'Workshop Thiết kế Hệ thống Nhúng & Tự động hóa HCMUTE (DEMO)',
    'Học thuật',
    'Thực hành thiết kế mạch và lập trình điều khiển cơ bản.',
    'Học kỳ 1 (2026 - 2027)', '2026-12-19T08:00:00+07:00', '2026-12-19T11:30:00+07:00',
    'Tòa nhà Trung tâm - HCMUTE (DEMO)', 5, 'Nguồn mẫu DEMO (Chưa nối CTSV HCMUTE)', NULL, FALSE, TRUE
  ),
  (
    'act-shared-volunteer-past', NULL,
    'Chiến dịch Chủ nhật Xanh cấp Liên trường (DEMO)',
    'Tình nguyện',
    'Hoạt động tình nguyện vệ sinh khuôn viên khu đô thị đại học.',
    'Học kỳ 1 (2026 - 2027)', '2026-11-15T07:00:00+07:00', '2026-11-15T11:30:00+07:00',
    'Khu Đô thị ĐHQG TP.HCM (DEMO)', 6, 'Nguồn mẫu DEMO (Hoạt động liên trường)', NULL, FALSE, TRUE
  ),
  (
    'act-shared-sports-hk2', NULL,
    'Giải chạy bộ Sinh viên Khỏe 2027 (DEMO)',
    'Thể thao - Văn nghệ',
    'Hoạt động rèn luyện thể chất dành cho sinh viên các trường đại học.',
    'Học kỳ 2 (2026 - 2027)', '2027-03-10T06:00:00+07:00', '2027-03-10T10:00:00+07:00',
    'Công viên Sáng tạo TP.HCM (DEMO)', 4, 'Nguồn mẫu DEMO (Hoạt động liên trường)', NULL, FALSE, TRUE
  )
ON CONFLICT (id) DO NOTHING;
