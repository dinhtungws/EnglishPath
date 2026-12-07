import { NextResponse } from "next/server";
import { dataMeta } from "@/data";
import { todayKey } from "@/lib/dates";
import { authenticateAdminApi } from "@/server/auth/session";
import { getOverrides } from "@/server/repos/overrides";
import { listAllProgress } from "@/server/repos/progress";
import { effectiveRole, listUsers } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  const [users, progressList, overrides] = await Promise.all([
    listUsers(),
    listAllProgress(),
    getOverrides(),
  ]);
  const today = todayKey();

  const totalXp = progressList.reduce((sum, item) => sum + item.progress.xp, 0);
  const activeToday = progressList.filter((item) => (item.progress.activity[today] ?? 0) > 0).length;
  const adminCount = users.filter((u) => effectiveRole(u) === "admin").length;

  return NextResponse.json({
    users: {
      total: users.length,
      admins: adminCount,
      disabled: users.filter((u) => u.disabled).length,
      activeToday,
    },
    learning: {
      totalXp,
      totalLessonsCompleted: progressList.reduce((sum, item) => sum + item.progress.lessonsDone.length, 0),
    },
    content: {
      ...dataMeta,
      overridesCount: Object.keys(overrides).length,
    },
  });
}
