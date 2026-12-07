import { parseEmailList } from "@/lib/roles";

/** Cấu hình môi trường phía server. KHÔNG import trong component client. */

export function getAdminEmails(): string[] {
  return parseEmailList(process.env.ADMIN_EMAILS);
}

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function isAuthSecretConfigured(): boolean {
  return Boolean(process.env.NEXTAUTH_SECRET);
}

/** Trạng thái cấu hình để hiển thị hướng dẫn trên trang đăng nhập (không lộ giá trị bí mật). */
export function getAuthStatus() {
  return {
    googleConfigured: isGoogleConfigured(),
    secretConfigured: isAuthSecretConfigured(),
    adminConfigured: getAdminEmails().length > 0,
  };
}
