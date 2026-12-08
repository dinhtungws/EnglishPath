import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

function resolvePublicOrigin(request: NextRequest): string {
  const configured = process.env.NEXTAUTH_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Bỏ qua nếu NEXTAUTH_URL không hợp lệ và dùng origin từ request
    }
  }
  return request.nextUrl.origin;
}

/**
 * Lớp chặn thô ở edge: yêu cầu có phiên đăng nhập hợp lệ cho khu vực admin và API cá nhân.
 * Việc kiểm tra QUYỀN ADMIN thật sự nằm ở server (requireAdminPage / authenticateAdminApi),
 * vì middleware không đọc được dữ liệu người dùng mới nhất.
 */
export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token?.uid) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const loginUrl = new URL("/login", resolvePublicOrigin(request));
  loginUrl.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/progress/:path*",
    "/api/progress",
    "/api/me/:path*",
    "/api/me",
    "/api/pvp/queue",
    "/api/pvp/rooms/:path*",
    "/api/pvp/rooms",
    "/api/pvp/matches/:path*",
    "/settings",
  ],
};
