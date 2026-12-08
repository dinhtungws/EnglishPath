"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { MascotSvg } from "@/components/layout/MascotSvg";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface LoginCardProps {
  googleConfigured: boolean;
  adminConfigured: boolean;
  callbackUrl: string;
  error?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  disabled: "Tài khoản này đã bị quản trị viên tạm khoá.",
  OAuthSignin: "Không thể kết nối tới Google OAuth. Kiểm tra lại GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET.",
  OAuthCallback:
    "Phiên đăng nhập không khớp (thiếu cookie xác thực) hoặc callback bị từ chối. Hãy bấm đăng nhập lại trong cùng 1 cửa sổ trình duyệt và kiểm tra Authorized redirect URI.",
  AccessDenied: "Đăng nhập bị từ chối hoặc tài khoản không hợp lệ.",
};

export function LoginCard({ googleConfigured, adminConfigured, callbackUrl, error }: LoginCardProps) {
  const [loading, setLoading] = useState(false);

  async function loginGoogle() {
    setLoading(true);
    await signIn("google", { callbackUrl });
  }

  return (
    <Card className="motion-panel-in mx-auto max-w-lg space-y-5">
      <div className="text-center">
        <MascotSvg float className="mx-auto h-16 w-16" />
        <h1 className="mt-3 text-3xl font-bold">Đăng nhập bằng Gmail</h1>
        <p className="mt-1 text-sm text-muted">
          Mở khoá toàn bộ 28 bài học A1–B2, đồng bộ tiến độ SRS trên mọi thiết bị và tham gia bảng xếp hạng.
        </p>
      </div>

      {error ? (
        <div className="motion-shake rounded-xl border-2 border-ink bg-rose-100 p-3 text-sm font-semibold text-zinc-950">
          {ERROR_MESSAGES[error] ?? `Lỗi đăng nhập: ${error}`}
        </div>
      ) : null}

      {googleConfigured ? (
        <Button
          variant="primary"
          size="lg"
          disabled={loading}
          onClick={() => void loginGoogle()}
          className="w-full py-3.5 text-base"
        >
          {loading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
          )}
          {loading ? "Đang chuyển sang Google..." : "Tiếp tục với tài khoản Google (Gmail)"}
        </Button>
      ) : (
        <div className="space-y-3 rounded-xl border-2 border-ink bg-amber-100 p-4 text-sm text-zinc-950">
          <p className="font-bold">⚠️ Chưa cấu hình Google OAuth trong .env.local</p>
          <p>
            Để kích hoạt nút đăng nhập bằng Gmail, hãy điền <code>GOOGLE_CLIENT_ID</code>,{" "}
            <code>GOOGLE_CLIENT_SECRET</code> và <code>ADMIN_EMAILS</code> vào file <code>.env.local</code> rồi khởi
            động lại server.
          </p>
          <p className="text-xs">
            Xem hướng dẫn từng bước (3 phút) trong file <code>docs/SETUP-GOOGLE-LOGIN.md</code>.
          </p>
        </div>
      )}

      {!adminConfigured ? (
        <p className="text-center text-xs text-muted">
          Mẹo Admin: thêm Gmail của bạn vào biến <code>ADMIN_EMAILS</code> trong <code>.env.local</code> để tự động
          được cấp quyền Quản trị viên.
        </p>
      ) : null}

      <div className="border-t-2 border-ink/15 pt-3 text-center text-xs text-muted">
        Bạn vẫn có thể học thử bài 1 của mọi cấp độ mà không cần đăng nhập ·{" "}
        <Link href="/roadmap" className="font-bold text-ink underline">
          Xem lộ trình
        </Link>
      </div>
    </Card>
  );
}
