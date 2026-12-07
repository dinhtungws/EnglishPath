import { NextResponse, type NextRequest } from "next/server";
import { isEnvAdmin } from "@/lib/roles";
import { authenticateAdminApi } from "@/server/auth/session";
import { getAdminEmails } from "@/server/config";
import { effectiveRole, getUserById, setDisabled, setRole } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  const targetId = context.params.id;
  const target = await getUserById(targetId);
  if (!target) {
    return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
  }

  let body: { role?: unknown; disabled?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  const protectedAdmin = isEnvAdmin(target.email, getAdminEmails());

  if (body.role !== undefined) {
    if (body.role !== "user" && body.role !== "admin") {
      return NextResponse.json({ error: "Vai trò không hợp lệ" }, { status: 400 });
    }
    if (protectedAdmin && body.role !== "admin") {
      return NextResponse.json(
        { error: "Email nằm trong ADMIN_EMAILS không thể hạ quyền từ giao diện" },
        { status: 400 },
      );
    }
    if (target.id === auth.user.id && body.role !== "admin") {
      return NextResponse.json({ error: "Không thể tự hạ quyền của chính mình" }, { status: 400 });
    }
    await setRole(targetId, body.role);
  }

  if (body.disabled !== undefined) {
    if (typeof body.disabled !== "boolean") {
      return NextResponse.json({ error: "disabled phải là boolean" }, { status: 400 });
    }
    if (target.id === auth.user.id && body.disabled) {
      return NextResponse.json({ error: "Không thể tự khoá tài khoản của chính mình" }, { status: 400 });
    }
    if (protectedAdmin && body.disabled) {
      return NextResponse.json({ error: "Không thể khoá tài khoản ADMIN_EMAILS" }, { status: 400 });
    }
    await setDisabled(targetId, body.disabled);
  }

  const updated = await getUserById(targetId);
  return NextResponse.json({
    user: updated
      ? { ...updated, role: effectiveRole(updated), isEnvAdmin: protectedAdmin }
      : null,
  });
}
