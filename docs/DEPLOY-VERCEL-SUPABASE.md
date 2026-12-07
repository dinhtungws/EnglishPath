# Hướng dẫn đưa EnglishPath lên mạng 24/7 MIỄN PHÍ (Vercel + Supabase)

Hệ thống đã hỗ trợ **tự động chuyển** sang **Supabase Postgres + Storage** ngay khi có biến môi trường `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY`. Mọi dữ liệu (tài khoản, tiến độ SRS, điểm Rank Elo, avatar tải lên, phòng đấu PvP 1v1) đều đồng bộ bền vững trên cloud.

---

## Bước 1: Tạo Database & Storage miễn phí trên Supabase (3 phút)
1. Vào https://supabase.com → đăng nhập bằng GitHub → bấm **New project**.
   - Đặt tên: `englishpath`
   - Region: chọn **Singapore (`ap-southeast-1`)** để truy cập từ Việt Nam nhanh nhất.
   - Đặt mật khẩu Database (lưu lại) → bấm **Create new project** (chờ ~1–2 phút).
2. Vào menu trái **SQL Editor → New query**:
   - Mở file `supabase/schema.sql` trong dự án (`D:\english-learning-platform\supabase\schema.sql`).
   - Copy **toàn bộ** nội dung dán vào khung SQL → bấm **Run** (góc dưới phải).
   - Hiện `Success. No rows returned` là xong cả **7 bảng dữ liệu + khóa bảo mật RLS + bucket `avatars`**!
3. Lấy 2 khóa kết nối: vào **Project Settings (bánh răng) → API** (hoặc **Connect / API Keys**):
   - Copy **Project URL** (`https://xxxxx.supabase.co`) → dùng cho `SUPABASE_URL`.
   - Copy **service_role** key (mục Secret / Legacy keys — **KHÔNG** dùng `anon` key và **KHÔNG** chia sẻ công khai) → dùng cho `SUPABASE_SERVICE_ROLE_KEY`.

---

## Bước 2: Đẩy mã nguồn lên GitHub (2 phút)
*(File `.gitignore` đã loại trừ sẵn `.env.local`, `storage/`, `node_modules/`, `.tools/` — đảm bảo KHÔNG lộ secret!)*

1. Vào https://github.com/new → tạo 1 repository mới (nên để **Private**), ví dụ `englishpath` (không tick thêm README).
2. Mở PowerShell trong `D:\english-learning-platform` và chạy (thay `<username>` bằng tên GitHub của bạn):
   ```powershell
   git remote add origin https://github.com/<username>/englishpath.git
   git branch -M main
   git push -u origin main
   ```

---

## Bước 3: Deploy miễn phí lên Vercel (2 phút)
1. Vào https://vercel.com → đăng nhập bằng **GitHub**.
2. Bấm **Add New… → Project** → chọn repo `englishpath` → bấm **Import**.
3. Mở mục **Environment Variables** và thêm đủ **7 biến** sau:

   | Name | Value |
   |---|---|
   | `NEXTAUTH_URL` | `https://ten-du-an.vercel.app` *(sau khi deploy xong có thể đổi sang tên miền riêng rồi Redeploy)* |
   | `NEXTAUTH_SECRET` | Copy từ file `.env.local` trên máy bạn |
   | `GOOGLE_CLIENT_ID` | Copy từ file `.env.local` |
   | `GOOGLE_CLIENT_SECRET` | Copy từ file `.env.local` |
   | `ADMIN_EMAILS` | Email Gmail của bạn |
   | `SUPABASE_URL` | `https://xxxxx.supabase.co` (từ Bước 1) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Khóa `service_role` (từ Bước 1) |

4. Bấm **Deploy** → chờ ~1–2 phút là web chạy online tại `https://ten-du-an.vercel.app`!

---

## Bước 4: Cập nhật Google Cloud Console cho tên miền mới (1 phút)
1. Mở https://console.cloud.google.com/apis/credentials → bấm vào **OAuth 2.0 Client ID** của bạn.
2. **Giữ nguyên** dòng `localhost:3000` (nếu còn muốn chạy thử trên máy) và **thêm**:
   - **Authorized JavaScript origins:** `https://ten-du-an.vercel.app`
   - **Authorized redirect URIs:** `https://ten-du-an.vercel.app/api/auth/callback/google`
3. Bấm **Save**.
4. Vào mục **Google Auth Platform → Audience** → bấm **Publish App** để **mọi người có Gmail** đều đăng nhập được.

---

## Bước 5: Gắn tên miền riêng (nếu có)
1. Trên Vercel → chọn dự án → **Settings → Domains** → nhập tên miền của bạn (vd `englishpath.id.vn` hoặc `englishpath.is-a.dev`).
2. Vercel hiện sẵn 1–2 bản ghi **DNS (`A` / `CNAME`)** → vào trang quản lý tên miền dán y hệt. Chờ 5–15 phút Vercel tự cấp chứng chỉ SSL `https://`.
3. Cập nhật lại `NEXTAUTH_URL=https://ten-mien-cua-ban` trên Vercel → bấm **Redeploy**, và thêm URL mới vào Google Cloud Console (như Bước 4).

> 💡 **Mẹo giữ Supabase Free không bị tạm dừng:** gói Free của Supabase sẽ tạm dừng nếu **7 ngày liên tiếp không có bất kỳ truy cập nào** (có thể bấm *Restore* miễn phí). Khi web có người vào học hằng tuần thì DB luôn hoạt động bình thường.
