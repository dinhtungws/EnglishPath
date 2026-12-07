import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { dataMeta, grammarTopics, lessons } from "@/data";
import { listPartsOfSpeech } from "@/data/dictionary-search";
import { todayKey } from "@/lib/dates";
import { isEnvAdmin } from "@/lib/roles";
import { requireAdminPage } from "@/server/auth/session";
import { getAdminEmails } from "@/server/config";
import { getOverrides } from "@/server/repos/overrides";
import { listAllProgress } from "@/server/repos/progress";
import { effectiveRole, listUsers } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quản trị hệ thống (Admin)",
};

export default async function AdminPage() {
  const admin = await requireAdminPage("/admin");
  const [users, progressList, overrides] = await Promise.all([
    listUsers(),
    listAllProgress(),
    getOverrides(),
  ]);

  const progressMap = new Map(progressList.map((item) => [item.userId, item.progress]));
  const envAdmins = getAdminEmails();
  const today = todayKey();

  const userRows = users.map((u) => {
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

  const stats = {
    totalUsers: userRows.length,
    admins: userRows.filter((u) => u.role === "admin").length,
    activeToday: progressList.filter((item) => (item.progress.activity[today] ?? 0) > 0).length,
    totalXp: progressList.reduce((sum, item) => sum + item.progress.xp, 0),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Bảng điều khiển Admin</span>
        </h1>
        <p className="mt-2 text-sm text-muted">
          Đăng nhập với quyền Quản trị viên: <strong>{admin.email}</strong>
        </p>
      </div>

      <AdminDashboard
        currentUserId={admin.id}
        stats={stats}
        users={userRows}
        overrides={overrides}
        partsOfSpeech={listPartsOfSpeech()}
        meta={dataMeta}
        lessons={lessons.map((l) => ({ id: l.id, level: l.level, title: l.title, wordCount: l.words.length }))}
        grammar={grammarTopics.map((g) => ({
          slug: g.slug,
          level: g.level,
          order: g.order,
          title: g.title,
          exerciseCount: g.exercises.length,
        }))}
      />
    </div>
  );
}
