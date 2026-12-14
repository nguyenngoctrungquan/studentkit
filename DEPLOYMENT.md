# Hướng dẫn Triển khai (Deployment Guide) — StudentKit

Tài liệu này hướng dẫn cách triển khai **StudentKit** từ môi trường phát triển lên môi trường thực tế với chi phí ban đầu thấp.

## Kiến trúc triển khai gợi ý
- **Database, Auth & Private Storage**: [Supabase](https://supabase.com/) (gói Free).
- **Backend (`server/`)**: [Render](https://render.com/) hoặc [Railway](https://railway.app/) (Node.js Web Service).
- **Frontend (`client/`)**: [Vercel](https://vercel.com/) hoặc [Netlify](https://netlify.com/) (Static Site / Vite).

---

## Bước 1: Thiết lập Supabase (Database & Storage)

1. Tạo project mới trên Supabase.
2. Vào **SQL Editor** và chạy lần lượt 5 script theo đúng thứ tự:
   1. `server/sql/001_stage2_profiles_schema.sql`
   2. `server/sql/002_stage3_study_tools_schema.sql`
   3. `server/sql/003_stage4_study_hub_schema.sql`
   4. `server/sql/004_stage5_training_points_schema.sql`
   5. `server/sql/005_stage6_auth_moderation_schema.sql`
3. Vào **Storage** $\rightarrow$ tạo một bucket **Private** (không bật Public) tên là:
   - `activity-evidences` (dùng để lưu ảnh/PDF minh chứng điểm rèn luyện riêng tư theo `profile_id`).
4. Vào **Project Settings $\rightarrow$ API** để lấy `Project URL` (`SUPABASE_URL`) và `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`).

---

## Bước 2: Deploy Backend (`server/`)

1. Tạo Web Service trỏ tới thư mục `server/`:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
2. Thiết lập các biến môi trường (Environment Variables):
   ```env
   PORT=4000
   CLIENT_ORIGIN=https://<domain-frontend-cua-ban>
   AUTH_SECRET=<chuoi-bi-mat-ngau-nhien-toi-thieu-32-ky-tu>
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```
3. Sau khi deploy, kiểm tra `GET https://<domain-backend>/api/health` trả về:
   `"storageMode": "supabase"`.

---

## Bước 3: Deploy Frontend (`client/`)

1. Tạo project trên Vercel/Netlify trỏ tới thư mục `client/`:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Thiết lập biến môi trường:
   ```env
   VITE_API_URL=https://<domain-backend>/api
   ```
3. Cập nhật lại `CLIENT_ORIGIN` ở Backend khớp chính xác domain Frontend vừa nhận (không có dấu `/` ở cuối).

---

## Lưu ý bảo mật trước khi công khai sản phẩm
- Đổi mật khẩu hoặc vô hiệu hóa/xóa các tài khoản demo (`*@studentkit.local`) trên database production.
- Tuyệt đối không đưa `SUPABASE_SERVICE_ROLE_KEY` hoặc `AUTH_SECRET` lên Frontend hoặc Git repository.
- Chỉ tích hợp nguồn dữ liệu thời khóa biểu tự động của trường khi có API/tệp công khai hợp lệ và được phép truy cập.
