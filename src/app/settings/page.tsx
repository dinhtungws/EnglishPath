import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { requireUser } from "@/server/auth/session";
import { getPlayerPvpStats } from "@/server/repos/pvp";
import { getUserById } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cài đặt tài khoản",
};

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [stored, pvpStats] = await Promise.all([
    getUserById(user.id),
    getPlayerPvpStats(user.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Cài đặt</span>
        </h1>
        <p className="mt-2 text-sm text-muted">
          Đổi tên hiển thị, chọn hoặc tải lên avatar, chỉnh giao diện và quyền riêng tư.
        </p>
      </div>
      <SettingsForm
        user={user}
        initialPublicProfile={stored?.publicProfile ?? true}
        hasGoogleImage={Boolean(stored?.googleImage)}
        pvpStats={pvpStats}
      />
    </div>
  );
}
