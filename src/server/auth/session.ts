import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { SessionUser } from "@/types/user";
import { effectiveRole, getUserById } from "../repos/users";
import { authOptions } from "./options";

/**
 * Lấy người dùng hiện tại từ phiên và đối chiếu lại dữ liệu server
 * (vai trò, trạng thái khoá) để thay đổi của admin có hiệu lực ngay.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const session = await getServerSession(authOptions);
    const id = session?.user?.id;
    if (!id) return null;

    const stored = await getUserById(id);
    if (!stored || stored.disabled) return null;

    return {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      image: stored.image,
      role: effectiveRole(stored),
    };
  } catch (err) {
    console.error("[auth] getCurrentUser failed:", err);
    return null;
  }
}

/** Dùng trong Server Component: bắt buộc đăng nhập. */
export async function requireUser(callbackUrl = "/"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/** Dùng trong Server Component: bắt buộc là admin, không phải admin thì về trang chủ. */
export async function requireAdminPage(callbackUrl = "/admin"): Promise<SessionUser> {
  const user = await requireUser(callbackUrl);
  if (user.role !== "admin") redirect("/?error=forbidden");
  return user;
}

export type ApiAuthResult = { user: SessionUser; error?: undefined } | { user?: undefined; error: NextResponse };

/** Dùng trong Route Handler: yêu cầu đăng nhập, trả 401 nếu chưa. */
export async function authenticateApi(): Promise<ApiAuthResult> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  return { user };
}

/** Dùng trong Route Handler: yêu cầu quyền admin, trả 401/403 nếu không đủ. */
export async function authenticateAdminApi(): Promise<ApiAuthResult> {
  const result = await authenticateApi();
  if (result.error) return result;
  if (result.user.role !== "admin") {
    return { error: NextResponse.json({ error: "Không đủ quyền" }, { status: 403 }) };
  }
  return result;
}
