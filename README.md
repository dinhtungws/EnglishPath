# EnglishPath — Học tiếng Anh từ A1 đến IELTS 6.5

Nền tảng học tiếng Anh chuẩn CEFR A1–B2 dành cho người Việt, thiết kế theo phong cách sổ tay giấy kẻ ô neo-brutalism, tách module rõ ràng từng lớp.

## Nguồn dữ liệu học thuật chuẩn
- **CEFR-J Vocabulary Profile 1.5** (Tono Laboratory, TUFS): 7.964 mục từ phân bậc A1–B2.
- **CMU Pronouncing Dictionary** (Carnegie Mellon University): phiên âm IPA giọng Mỹ tự động chuyển đổi từ ARPAbet.
- **Princeton WordNet 3.0**: định nghĩa học thuật tiếng Anh.
- **Nội dung biên soạn tiếng Việt** (`data-sources/curated/`): 28 bài từ vựng (A1–B2), 12 chuyên đề ngữ pháp + 72 câu trắc nghiệm, bảng 44 âm IPA.

## Cấu trúc thư mục (tách module)
```
D:\english-learning-platform\
├── data-sources/          # Nguồn dữ liệu thô & nội dung biên soạn JSON
├── docs/                  # Tài liệu cấu hình Google OAuth & Admin
├── scripts/               # Pipeline Python (CEFR-J + CMUdict + WordNet -> JSON)
├── src/
│   ├── app/               # App Router pages + API route handlers
│   ├── components/
│   │   ├── admin/         # Bảng điều khiển Admin, quản lý user, biên tập từ điển
│   │   ├── auth/          # Trang đăng nhập Google
│   │   ├── battle/        # Đấu trí từ vựng Arena (RPG)
│   │   ├── courses/       # Danh sách bài theo cấp độ
│   │   ├── dictionary/    # Tra cứu từ điển CEFR
│   │   ├── grammar/       # Thực hành bài tập ngữ pháp
│   │   ├── layout/        # Navbar, Footer, Mascot, AuthGate
│   │   ├── lesson/        # 6 chế độ học (List, Flashcard, Quiz, Typing, Cloze, Listen)
│   │   ├── pronunciation/ # Bảng 44 âm IPA tương tác
│   │   ├── providers/     # AuthProvider, ThemeProvider, ProgressProvider
│   │   ├── review/        # Ôn tập SRS Leitner 5 hộp
│   │   └── ui/            # Button, Card, Badge, ProgressBar, SpeakButton
│   ├── data/              # Loader + tìm kiếm từ điển + JSON sinh tự động
│   ├── lib/               # Logic thuần (SRS, streak, quiz, text, roles, validate, merge)
│   ├── server/            # Auth NextAuth, RBAC Admin, lưu trữ JSON an toàn ghi đồng thời
│   ├── styles/            # Biến màu sáng/tối & nền giấy kẻ ô
│   └── types/             # Định nghĩa kiểu TypeScript
└── tests/                 # Unit tests cho các module lõi
```

## Cách chạy trên máy (Windows)
Dự án đã có sẵn Node.js portable trong `.tools\node\`, bạn chỉ cần chạy:
```powershell
.\start.ps1
```
Hoặc tự chạy các lệnh sau khi thêm `.tools\node` vào `PATH`:
- `npm run dev` — Chạy server phát triển tại http://localhost:3000
- `npm run build` — Build bản production
- `npm run typecheck` — Kiểm tra kiểu TypeScript
- `npm test` — Chạy bộ unit test
- `npm run data:build` — Sinh lại dữ liệu JSON sau khi sửa nội dung trong `data-sources/curated/`

## Bật đăng nhập Gmail & quyền Admin
Xem hướng dẫn chi tiết trong `docs/SETUP-GOOGLE-LOGIN.md`.
