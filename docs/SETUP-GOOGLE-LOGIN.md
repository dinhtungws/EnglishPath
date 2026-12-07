# Hướng dẫn bật Đăng nhập Gmail & cấp quyền Admin (3 phút)

Website đã tích hợp sẵn **NextAuth + Google OAuth** và cơ chế phân quyền **Admin phía server**. Để nút **Đăng nhập bằng Gmail** hoạt động và bạn có quyền **Admin**, làm đúng 4 bước sau:

## Bước 1: Tạo OAuth Client trên Google Cloud Console
1. Truy cập https://console.cloud.google.com/apis/credentials (đăng nhập bằng Gmail của bạn).
2. Tạo một Project mới (ví dụ `EnglishPath`) nếu chưa có.
3. Vào **OAuth consent screen** (hoặc **Google Auth Platform → Branding / Audience**):
   - Chọn loại **External** (Dành cho mọi tài khoản Gmail).
   - Điền **App name** (ví dụ `EnglishPath`) và **User support email** (Gmail của bạn).
   - Ở mục **Test users**, thêm email Gmail của bạn (nếu ứng dụng đang ở chế độ Testing).
4. Vào **Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins:
     ```
     http://localhost:3000
     ```
   - Authorized redirect URIs:
     ```
     http://localhost:3000/api/auth/callback/google
     ```
5. Nhấn **Create**, sao chép **Client ID** và **Client Secret**.

## Bước 2: Điền vào file `.env.local`
Mở file `D:\english-learning-platform\.env.local` và điền thông tin thật:

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=giu-nguyen-chuoi-ngau-nhien-da-tao-san

GOOGLE_CLIENT_ID=dan-client-id-cua-ban.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=dan-client-secret-cua-ban

# Điền đúng email Gmail của bạn để tự động nhận quyền Admin
ADMIN_EMAILS=ten_gmail_cua_ban@gmail.com
```

> Có thể thêm nhiều Admin bằng cách ngăn cách bởi dấu phẩy:
> `ADMIN_EMAILS=admin1@gmail.com,admin2@gmail.com`

## Bước 3: Khởi động lại server
Chạy file `start.ps1` (hoặc `npm run dev`) để nạp lại biến môi trường mới.

## Bước 4: Đăng nhập & vào trang Admin
1. Mở http://localhost:3000/login → nhấn **Tiếp tục với tài khoản Google (Gmail)**.
2. Đăng nhập bằng đúng Gmail đã ghi trong `ADMIN_EMAILS`.
3. Nút **Admin** màu đỏ sẽ tự động xuất hiện trên thanh điều hướng → truy cập http://localhost:3000/admin để quản lý người dùng, phân quyền, khoá tài khoản và biên tập nghĩa tiếng Việt cho từ điển.
