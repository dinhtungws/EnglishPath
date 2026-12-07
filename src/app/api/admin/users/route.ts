import { NextResponse } from "next/server";
import { isEnvAdmin } from "@/lib/roles";
import { authenticateAdminApi } from "@/server/auth/session";
import { getAdminEmails } from "@/server/config";
import { listAllProgress } from "@/server/repos/progress";
import { effectiveRole, listUsers } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  const [users, progressList] = await Promise.all([listUsers(), listAllProgress()]);
  const progressMap = new Map(progressList.map((item) => [item.userId, item.progress]));
  const envAdmins = getAdminEmails();

  const rows = users.map((u) => {
    const p = progressMap.get(u.id);
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      image: u.image,
      role: effectiveRole(u),
      isEnvAdmin: isEnvAdmin(u.email, envAdmins),
      disabled: u.disabled,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
      xp: p?.xp ?? 0,
      lessonsDone: p?.lessonsDone.length ?? 0,
    };
  });

  return NextResponse.json({ users: rows });
}
