# StudentKit

Nền tảng hỗ trợ sinh viên nhiều trường đại học quản lý học tập, tra cứu tài liệu theo ngành/môn học và theo dõi hoạt động – điểm rèn luyện.

## Các phân hệ đã hoàn thiện (7/7 giai đoạn)

1. **Nền tảng giao diện & Chọn trường**: Tìm kiếm và chọn trường (`UIT`, `HCMUS`, `HCMUT`, `UTC2`, `HCMUTE`), bố cục responsive với `Sidebar`, `Topbar`, `Dashboard`.
2. **Mô hình Hồ sơ trường (`Active` / `Archived`)**: Mỗi tài khoản chỉ có 1 trường `Active` tại một thời điểm; chuyển trường không làm mất dữ liệu cũ; hỗ trợ khôi phục hồ sơ cũ hoặc tạo hồ sơ mới. Toàn bộ dữ liệu cá nhân tách biệt theo `profile_id`.
3. **Công cụ học tập (độc lập với ngành học)**:
   - **Tính GPA**: Nhập/sửa/xóa môn học, tính GPA học kỳ & tích lũy theo trọng số tín chỉ, bảng quy đổi điểm hệ 10 $\rightarrow$ hệ 4 cấu hình riêng cho từng trường.
   - **Thời khóa biểu**: Kiến trúc `UniversityAdapter` tách biệt cho 5 trường; tra cứu MSSV (chặn vượt xác thực khi cổng trường yêu cầu đăng nhập, hỗ trợ chế độ `DEMO`); tải lên file **CSV / Excel (`.xlsx`) / PDF**; xem theo **Tuần / Tháng / Bảng**; ghi chú và chỉnh sửa cá nhân không làm thay đổi dữ liệu gốc khi đồng bộ lại.
4. **Kho học tập (nơi duy nhất chọn ngành học)**: Luồng lọc `Trường -> Khoa -> Ngành -> Khóa -> Chương trình đào tạo -> Môn học`; tách bạch môn chuẩn hóa dùng chung (`subjects`) với mã môn/đề cương riêng từng trường (`university_subjects`); đủ 7 mục nội dung mỗi môn.
5. **Điểm rèn luyện**: Tìm kiếm & lọc hoạt động, lưu yêu thích, theo dõi đăng ký/tham gia, tải lên minh chứng riêng tư, xem lịch sử theo học kỳ và tách biệt **Điểm dự kiến** với **Điểm chính thức**.
6. **Tài khoản, Phân quyền & Kiểm duyệt**: Đăng ký, đăng nhập, đăng xuất (JWT + `scrypt`), chỉnh sửa họ tên và MSSV tùy chọn, gửi đóng góp nội dung (`submissions`), bảng điều khiển kiểm duyệt cho `moderator`/`admin`, xác nhận điểm rèn luyện chính thức và phân quyền người dùng.
7. **Sao lưu, Bảo mật & Kiểm thử**: Xuất bản sao lưu dữ liệu hồ sơ (`JSON`) theo `profile_id`, xử lý lỗi file/JSON/HTTP an toàn, bộ test tự động toàn diện và tài liệu triển khai ([DEPLOYMENT.md](./DEPLOYMENT.md)).

## Tình trạng dữ liệu
- **Chế độ mặc định khi chưa cấu hình Supabase**: Hệ thống chạy qua `Local JSON Store` (`server/data/demo-store.json`) và gắn nhãn `Local JSON (DEMO)` trên giao diện.
- **Dữ liệu trường học, đề cương Kho học tập, hoạt động Điểm rèn luyện và tra cứu MSSV**: Hiện đang dùng dữ liệu hạt giống `DEMO` và cấu hình tham khảo cho tới khi kết nối nguồn chính thức của từng trường.

## Cấu trúc thư mục

```text
studentkit/
├── README.md
├── DEPLOYMENT.md
├── client/                       # Frontend React + Vite
│   └── src/
│       ├── components/           # Layout, common UI, study-tools, study-hub, training-points, account
│       ├── data/                 # Danh sách trường và hằng số
│       ├── hooks/                # useUniversitySelection (Auth + Profile state)
│       ├── pages/                # Auth, SelectUniversity, Dashboard, StudyTools, StudyHub, TrainingPoints, Account
│       ├── services/             # apiClient.js
│       └── styles/               # tokens.css, global.css
└── server/                       # Backend Node.js + Express
    ├── sql/                      # 001 -> 005 scripts cho Supabase PostgreSQL
    ├── tests/                    # Bộ kiểm thử tự động studentkit.test.mjs
    └── src/
        ├── adapters/schedule/    # UniversityAdapter riêng cho từng trường & parser CSV/XLSX/PDF
        ├── config/               # env.js, supabase.js
        ├── controllers/          # profile, gpa, schedule, studyHub, trainingPoints, auth, moderation
        ├── data/                 # Dữ liệu seed DEMO (studyHubSeed, activitiesSeed)
        ├── middleware/           # authMiddleware.js (requireAuth, requireRole)
        ├── repositories/         # Lớp truy xuất dữ liệu hỗ trợ cả Local JSON & Supabase
        ├── routes/               # apiRoutes.js
        └── utils/                # gpaCalculator.js, authSecurity.js
```

## Chạy và kiểm thử cục bộ

1. **Chạy kiểm thử tự động Backend (`node --test`)**:
   ```bash
   cd server
   npm install
   npm test
   ```
2. **Chạy Backend & Frontend**:
   - Terminal 1:
     ```bash
     cd server && npm run dev
     ```
   - Terminal 2:
     ```bash
     cd client && npm install && npm run dev
     ```
   - Mở `http://localhost:5173`.

Chi tiết cấu hình **Supabase PostgreSQL thật** và deploy lên **Render + Vercel**, xem [DEPLOYMENT.md](./DEPLOYMENT.md).
