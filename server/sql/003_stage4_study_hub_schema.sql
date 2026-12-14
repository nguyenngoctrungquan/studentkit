-- ============================================================================
-- StudentKit - Giai đoạn 4: Database Schema cho Kho học tập
-- Hệ quản trị: PostgreSQL (Supabase)
-- Chạy script này sau 001 và 002 trong Supabase SQL Editor.
-- ============================================================================

-- 1. Khoa thuộc từng trường
CREATE TABLE IF NOT EXISTS faculties (
  id TEXT PRIMARY KEY,
  university_id TEXT NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (university_id, code)
);

-- 2. Ngành học thuộc Khoa
CREATE TABLE IF NOT EXISTS majors (
  id TEXT PRIMARY KEY,
  faculty_id TEXT NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (faculty_id, code)
);

-- 3. Chương trình đào tạo theo Ngành & Khóa tuyển sinh
CREATE TABLE IF NOT EXISTS curricula (
  id TEXT PRIMARY KEY,
  major_id TEXT NOT NULL REFERENCES majors(id) ON DELETE CASCADE,
  intake_year TEXT NOT NULL,
  name TEXT NOT NULL,
  total_credits INTEGER NOT NULL DEFAULT 130,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (major_id, intake_year, name)
);

-- 4. Môn học chuẩn hóa dùng chung toàn nền tảng
CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  canonical_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  default_credits INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Môn học riêng theo từng trường & chương trình đào tạo
CREATE TABLE IF NOT EXISTS university_subjects (
  id TEXT PRIMARY KEY,
  university_id TEXT NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  curriculum_id TEXT NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  local_code TEXT NOT NULL,
  local_name TEXT NOT NULL,
  credits INTEGER NOT NULL DEFAULT 3,
  semester_order INTEGER NOT NULL DEFAULT 1,
  syllabus_summary TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (curriculum_id, local_code)
);

CREATE INDEX IF NOT EXISTS idx_uni_subjects_lookup
  ON university_subjects (university_id, curriculum_id, subject_id);

-- 6. Kho tài liệu & nội dung học tập (7 loại nội dung)
--    university_subject_id = NULL -> nội dung chuẩn hóa dùng chung mọi trường học môn subject_id
--    university_subject_id != NULL -> nội dung/đề cương/đề thi riêng của trường đó
CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  university_subject_id TEXT NULL REFERENCES university_subjects(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (
    type IN ('overview', 'syllabus', 'theory', 'document', 'exercise', 'review', 'mock_exam')
  ),
  chapter TEXT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  answer_hint TEXT NULL,
  resource_url TEXT NULL,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_materials_subject
  ON materials (subject_id, university_subject_id, type);

-- 7. Lưu lựa chọn Khoa/Ngành/Khóa riêng trong Kho học tập theo profile_id (tùy chọn)
CREATE TABLE IF NOT EXISTS profile_study_preferences (
  profile_id UUID PRIMARY KEY REFERENCES user_university_profiles(id) ON DELETE CASCADE,
  university_id TEXT NULL REFERENCES universities(id) ON DELETE SET NULL,
  faculty_id TEXT NULL REFERENCES faculties(id) ON DELETE SET NULL,
  major_id TEXT NULL REFERENCES majors(id) ON DELETE SET NULL,
  intake_year TEXT NULL,
  curriculum_id TEXT NULL REFERENCES curricula(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Seed dữ liệu mẫu DEMO cho Kho học tập (đa trường & tách môn chuẩn hóa)
-- ============================================================================

INSERT INTO faculties (id, university_id, code, name) VALUES
  ('fac-uit-khmt', 'uit', 'CS', 'Khoa Khoa học Máy tính'),
  ('fac-uit-cnpm', 'uit', 'SE', 'Khoa Công nghệ Phần mềm'),
  ('fac-hcmus-cntt', 'hcmus', 'FIT', 'Khoa Công nghệ Thông tin'),
  ('fac-hcmut-khktmt', 'hcmut', 'CSE', 'Khoa Khoa học và Kỹ thuật Máy tính'),
  ('fac-utc2-cntt', 'utc2', 'IT', 'Bộ môn Công nghệ Thông tin'),
  ('fac-hcmute-cntt', 'hcmute', 'FIT', 'Khoa Công nghệ Thông tin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO majors (id, faculty_id, code, name) VALUES
  ('maj-uit-khmt', 'fac-uit-khmt', '7480101', 'Khoa học Máy tính'),
  ('maj-uit-ktpm', 'fac-uit-cnpm', '7480103', 'Kỹ thuật Phần mềm'),
  ('maj-hcmus-khmt', 'fac-hcmus-cntt', '7480101', 'Khoa học Máy tính'),
  ('maj-hcmut-khmt', 'fac-hcmut-khktmt', '7480101', 'Khoa học Máy tính'),
  ('maj-utc2-cntt', 'fac-utc2-cntt', '7480201', 'Công nghệ Thông tin'),
  ('maj-hcmute-cntt', 'fac-hcmute-cntt', '7480201', 'Công nghệ Thông tin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO curricula (id, major_id, intake_year, name, total_credits, is_demo) VALUES
  ('cur-uit-khmt-2025', 'maj-uit-khmt', 'K2025', 'CTĐT Chuẩn KHMT K2025 (DEMO)', 130, TRUE),
  ('cur-uit-khmt-2026', 'maj-uit-khmt', 'K2026', 'CTĐT Chuẩn KHMT K2026 (DEMO)', 128, TRUE),
  ('cur-uit-ktpm-2026', 'maj-uit-ktpm', 'K2026', 'CTĐT Chuẩn KTPM K2026 (DEMO)', 130, TRUE),
  ('cur-hcmus-khmt-2026', 'maj-hcmus-khmt', 'K2026', 'CTĐT Đại trà CNTT K2026 (DEMO)', 138, TRUE),
  ('cur-hcmut-khmt-2026', 'maj-hcmut-khmt', 'K2026', 'CTĐT Tiêu chuẩn KHMT K2026 (DEMO)', 142, TRUE),
  ('cur-utc2-cntt-2026', 'maj-utc2-cntt', 'K2026', 'CTĐT Kỹ sư CNTT K2026 (DEMO)', 150, TRUE),
  ('cur-hcmute-cntt-2026', 'maj-hcmute-cntt', 'K2026', 'CTĐT Cử nhân CNTT K2026 (DEMO)', 132, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO subjects (id, canonical_code, name, description, default_credits) VALUES
  (
    'sub-dsa',
    'STD-DSA',
    'Cấu trúc dữ liệu và Giải thuật',
    'Môn học nền tảng chuẩn hóa về danh sách liên kết, ngăn xếp, hàng đợi, cây, đồ thị và phân tích độ phức tạp thuật toán.',
    4
  ),
  (
    'sub-db',
    'STD-DB',
    'Cơ sở dữ liệu',
    'Môn học nền tảng chuẩn hóa về mô hình quan hệ, đại số quan hệ, SQL, chuẩn hóa lược đồ và giao dịch.',
    4
  ),
  (
    'sub-se',
    'STD-SE',
    'Nhập môn Công nghệ Phần mềm',
    'Môn học chuẩn hóa về quy trình phát triển phần mềm, phân tích yêu cầu, thiết kế kiến trúc và kiểm thử.',
    3
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO university_subjects (
  id, university_id, curriculum_id, subject_id, local_code, local_name, credits, semester_order, syllabus_summary, is_demo
) VALUES
  ('usub-uit-dsa-25', 'uit', 'cur-uit-khmt-2025', 'sub-dsa', 'IT003', 'Cấu trúc dữ liệu và giải thuật', 4, 2, 'Đề cương mẫu UIT: Cài đặt bằng C++, chú trọng thực hành trên hệ thống chấm bài tự động.', TRUE),
  ('usub-uit-dsa-26', 'uit', 'cur-uit-khmt-2026', 'sub-dsa', 'IT003', 'Cấu trúc dữ liệu và giải thuật', 4, 2, 'Đề cương mẫu UIT K2026: Bổ sung nội dung cây cân bằng và bảng băm.', TRUE),
  ('usub-uit-db-26', 'uit', 'cur-uit-khmt-2026', 'sub-db', 'IT004', 'Cơ sở dữ liệu', 4, 3, 'Đề cương mẫu UIT: Đại số quan hệ, SQL Server/PostgreSQL, chuẩn 1NF-BCNF.', TRUE),
  ('usub-uit-se-26', 'uit', 'cur-uit-ktpm-2026', 'sub-se', 'SE104', 'Nhập môn Công nghệ phần mềm', 4, 3, 'Đề cương mẫu Khoa CNPM UIT: Quy trình Agile/Scrum và đồ án nhóm.', TRUE),
  ('usub-hcmus-dsa-26', 'hcmus', 'cur-hcmus-khmt-2026', 'sub-dsa', 'CSC10004', 'Cấu trúc dữ liệu và giải thuật', 4, 2, 'Đề cương mẫu HCMUS: Chú trọng đánh giá thực nghiệm thời gian chạy các thuật toán sắp xếp và tìm kiếm.', TRUE),
  ('usub-hcmus-db-26', 'hcmus', 'cur-hcmus-khmt-2026', 'sub-db', 'CSC10006', 'Cơ sở dữ liệu', 4, 3, 'Đề cương mẫu HCMUS: Thiết kế ERD, đại số quan hệ và tối ưu truy vấn SQL.', TRUE),
  ('usub-hcmut-dsa-26', 'hcmut', 'cur-hcmut-khmt-2026', 'sub-dsa', 'CO2003', 'Cấu trúc dữ liệu và giải thuật', 4, 3, 'Đề cương mẫu HCMUT: Phân tích thuật toán đệ quy, cây AVL, đồ thị.', TRUE),
  ('usub-utc2-dsa-26', 'utc2', 'cur-utc2-cntt-2026', 'sub-dsa', 'UTC2-IT203', 'Cấu trúc dữ liệu và giải thuật', 3, 3, 'Đề cương mẫu UTC2: Cấu trúc dữ liệu cơ bản và ứng dụng giải thuật đồ thị.', TRUE),
  ('usub-hcmute-db-26', 'hcmute', 'cur-hcmute-cntt-2026', 'sub-db', 'DBMS230285', 'Hệ quản trị Cơ sở dữ liệu', 3, 3, 'Đề cương mẫu HCMUTE: Thiết kế CSDL quan hệ, Stored Procedure và Transaction.', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO materials (
  id, subject_id, university_subject_id, type, chapter, title, content, answer_hint, status, is_demo
) VALUES
  ('mat-dsa-ov-1', 'sub-dsa', NULL, 'overview', NULL, 'Tổng quan môn Cấu trúc dữ liệu và Giải thuật (Chuẩn hóa)', 'Môn học giúp sinh viên hiểu cách tổ chức dữ liệu hiệu quả trong bộ nhớ và lựa chọn thuật toán tối ưu theo độ phức tạp thời gian/không gian (Big-O).', NULL, 'approved', TRUE),
  ('mat-dsa-syl-uit', 'sub-dsa', 'usub-uit-dsa-26', 'syllabus', NULL, 'Đề cương tóm tắt IT003 - UIT (DEMO)', 'Gồm 15 tuần lý thuyết và 5 buổi thực hành: Độ phức tạp thuật toán, Danh sách liên kết, Stack/Queue, Cây nhị phân tìm kiếm, Bảng băm, Đồ thị.', NULL, 'approved', TRUE),
  ('mat-dsa-syl-hcmus', 'sub-dsa', 'usub-hcmus-dsa-26', 'syllabus', NULL, 'Đề cương tóm tắt CSC10004 - HCMUS (DEMO)', 'Tập trung cài đặt cấu trúc dữ liệu bằng con trỏ C++, đo đạc thực nghiệm các thuật toán sắp xếp và giải quyết bài toán đồ thị.', NULL, 'approved', TRUE),
  ('mat-dsa-th-1', 'sub-dsa', NULL, 'theory', 'Chương 1: Đánh giá độ phức tạp thuật toán', 'Ký pháp Big-O, Omega, Theta', 'Big-O mô tả cận trên tiệm cận của số phép toán cơ bản khi kích thước đầu vào n tiến ra vô cùng. Ví dụ: tìm kiếm nhị phân có độ phức tạp O(log n).', NULL, 'approved', TRUE),
  ('mat-dsa-th-2', 'sub-dsa', NULL, 'theory', 'Chương 2: Danh sách liên kết & Ngăn xếp', 'Cài đặt Linked List, Stack, Queue', 'Danh sách liên kết cho phép chèn/xóa ở đầu với O(1) nhưng truy cập ngẫu nhiên tốn O(n). Stack hoạt động theo LIFO, Queue theo FIFO.', NULL, 'approved', TRUE),
  ('mat-dsa-doc-1', 'sub-dsa', NULL, 'document', NULL, 'Slide tóm tắt bài giảng DSA (Bản mẫu DEMO)', 'Tài liệu tổng hợp sơ đồ minh họa từng cấu trúc dữ liệu và bảng so sánh độ phức tạp các thuật toán sắp xếp.', NULL, 'approved', TRUE),
  ('mat-dsa-ex-1', 'sub-dsa', NULL, 'exercise', NULL, 'Bài tập thực hành: Đảo ngược danh sách liên kết đơn', 'Cho con trỏ head của danh sách liên kết đơn, viết hàm đảo ngược danh sách với độ phức tạp bộ nhớ O(1).', 'Dùng 3 con trỏ prev, curr, next duyệt qua danh sách một lần.', 'approved', TRUE),
  ('mat-dsa-rev-1', 'sub-dsa', NULL, 'review', NULL, 'Câu hỏi ôn tập: Khi nào dùng QuickSort thay vì MergeSort?', 'So sánh độ phức tạp trường hợp trung bình/xấu nhất, tính ổn định (stability) và bộ nhớ phụ giữa QuickSort và MergeSort.', 'QuickSort dùng O(log n) bộ nhớ stack nhưng trường hợp xấu là O(n^2); MergeSort ổn định và luôn O(n log n) nhưng tốn O(n) bộ nhớ phụ.', 'approved', TRUE),
  ('mat-dsa-exam-uit', 'sub-dsa', 'usub-uit-dsa-26', 'mock_exam', NULL, 'Đề thi thử giữa kỳ IT003 - UIT (Mẫu DEMO)', 'Câu 1 (3đ): Tính độ phức tạp của đoạn vòng lặp lồng nhau.\nCâu 2 (4đ): Viết hàm kiểm tra dấu ngoặc hợp lệ bằng Stack.\nCâu 3 (3đ): Duyệt cây BST theo thứ tự LNR.', 'Câu 2: Push ngoặc mở vào Stack, gặp ngoặc đóng thì pop kiểm tra cặp tương ứng.', 'approved', TRUE),
  ('mat-db-ov-1', 'sub-db', NULL, 'overview', NULL, 'Tổng quan môn Cơ sở dữ liệu (Chuẩn hóa)', 'Trang bị nền tảng thiết kế lược đồ cơ sở dữ liệu quan hệ, truy vấn SQL chuẩn và đảm bảo toàn vẹn dữ liệu.', NULL, 'approved', TRUE),
  ('mat-db-syl-uit', 'sub-db', 'usub-uit-db-26', 'syllabus', NULL, 'Đề cương tóm tắt IT004 - UIT (DEMO)', 'Gồm 5 phần chính: Mô hình ERD, Mô hình quan hệ, Đại số quan hệ, Ngôn ngữ SQL và Phụ thuộc hàm / Dạng chuẩn.', NULL, 'approved', TRUE),
  ('mat-db-th-1', 'sub-db', NULL, 'theory', 'Chương 1: Mô hình quan hệ & Đại số quan hệ', 'Các phép toán Chọn (σ), Chiếu (π), Kết (⋈)', 'Phép Chọn lọc các bộ thỏa điều kiện; phép Chiếu chọn cột; phép Kết ghép 2 quan hệ dựa trên thuộc tính chung.', NULL, 'approved', TRUE),
  ('mat-db-doc-1', 'sub-db', NULL, 'document', NULL, 'Bảng tổng hợp câu lệnh SQL hay dùng (DEMO)', 'Tổng hợp SELECT, JOIN, GROUP BY, HAVING, Subquery và Window Functions cơ bản.', NULL, 'approved', TRUE),
  ('mat-db-ex-1', 'sub-db', NULL, 'exercise', NULL, 'Bài tập chuẩn hóa lược đồ lên dạng chuẩn 3NF', 'Cho lược đồ R(A, B, C, D) và tập phụ thuộc hàm F = {A -> B, B -> C}. Hãy phân rã R về dạng chuẩn 3NF bảo toàn thông tin.', 'Tách thành R1(A, B), R2(B, C) và R3(A, D) để giữ khóa A.', 'approved', TRUE),
  ('mat-db-rev-1', 'sub-db', NULL, 'review', NULL, 'Câu hỏi ôn tập: Phân biệt WHERE và HAVING trong SQL', 'WHERE lọc từng dòng trước khi gom nhóm GROUP BY; HAVING lọc trên các nhóm sau khi đã tính hàm tổng hợp.', 'Ghi nhớ: WHERE không dùng được trực tiếp với COUNT/SUM, HAVING thì có.', 'approved', TRUE),
  ('mat-db-exam-1', 'sub-db', NULL, 'mock_exam', NULL, 'Đề thi thử cuối kỳ Cơ sở dữ liệu (Mẫu DEMO)', 'Phần 1: Vẽ ERD quản lý thư viện.\nPhần 2: Viết 4 câu truy vấn SQL có GROUP BY và JOIN.\nPhần 3: Tìm tất cả các khóa của lược đồ quan hệ.', 'Phần 3: Tìm bao đóng của tập thuộc tính không xuất hiện ở vế phải trước.', 'approved', TRUE),
  ('mat-se-ov-1', 'sub-se', NULL, 'overview', NULL, 'Tổng quan Nhập môn Công nghệ Phần mềm (Chuẩn hóa)', 'Giới thiệu vòng đời phát triển phần mềm (SDLC), thu thập yêu cầu, thiết kế hướng đối tượng và quy trình làm việc nhóm.', NULL, 'approved', TRUE),
  ('mat-se-syl-uit', 'sub-se', 'usub-uit-se-26', 'syllabus', NULL, 'Đề cương tóm tắt SE104 - UIT (DEMO)', 'Thực hành xây dựng một ứng dụng hoàn chỉnh theo nhóm theo mô hình lặp tăng trưởng / Scrum.', NULL, 'approved', TRUE),
  ('mat-se-th-1', 'sub-se', NULL, 'theory', 'Chương 1: Quy trình phát triển phần mềm', 'Waterfall, Iterative và Agile / Scrum', 'Waterfall phù hợp yêu cầu ổn định; Agile/Scrum chia nhỏ theo Sprint giúp thích nghi nhanh với thay đổi.', NULL, 'approved', TRUE),
  ('mat-se-doc-1', 'sub-se', NULL, 'document', NULL, 'Mẫu tài liệu đặc tả yêu cầu SRS (DEMO)', 'Cấu trúc chuẩn một bản đặc tả yêu cầu chức năng và phi chức năng cho đồ án sinh viên.', NULL, 'approved', TRUE),
  ('mat-se-ex-1', 'sub-se', NULL, 'exercise', NULL, 'Bài tập viết User Story & Acceptance Criteria', 'Viết 3 User Story cho chức năng đăng ký môn học của sinh viên kèm tiêu chí nghiệm thu.', 'Theo mẫu: As a [role], I want [goal], so that [benefit].', 'approved', TRUE),
  ('mat-se-rev-1', 'sub-se', NULL, 'review', NULL, 'Câu hỏi ôn tập: Phân biệt Unit Test và Integration Test', 'Unit Test kiểm tra từng hàm/module độc lập; Integration Test kiểm tra sự phối hợp giữa nhiều module hoặc với Database.', 'Đừng quên nhắc tới vai trò của Mock/Stub trong Unit Test.', 'approved', TRUE),
  ('mat-se-exam-1', 'sub-se', 'usub-uit-se-26', 'mock_exam', NULL, 'Đề ôn tập thi cuối kỳ SE104 - UIT (Mẫu DEMO)', 'Câu 1: Vẽ Use Case Diagram.\nCâu 2: Phân tích ưu nhược điểm mô hình Scrum.\nCâu 3: Thiết kế các ca kiểm thử (Test Case) theo phân vùng tương đương.', 'Câu 3: Chia miền đầu vào thành vùng hợp lệ và không hợp lệ.', 'approved', TRUE)
ON CONFLICT (id) DO NOTHING;
