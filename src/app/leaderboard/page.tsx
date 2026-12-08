import type { Metadata } from "next";
import type { LeaderboardEntry } from "@/app/api/leaderboard/route";
import { LeaderboardClient } from "@/components/leaderboard/LeaderboardClient";
import { todayKey } from "@/lib/dates";
import { activeStreak } from "@/lib/streak";
import { listAllProgress } from "@/server/repos/progress";
import { getPublicPvpRankings } from "@/server/repos/rankings-view";
import { listUsers } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảng xếp hạng học viên & Rank PvP",
};

export default async function LeaderboardPage() {
  const [users, progressList, byRank] = await Promise.all([
    listUsers().catch((err) => {
      console.error("[leaderboard] listUsers failed:", err);
      return [];
    }),
    listAllProgress().catch((err) => {
      console.error("[leaderboard] listAllProgress failed:", err);
      return [];
    }),
    getPublicPvpRankings(20).catch((err) => {
      console.error("[leaderboard] getPublicPvpRankings failed:", err);
      return [];
    }),
  ]);
  const progressMap = new Map(progressList.map((item) => [item.userId, item.progress]));
  const today = todayKey();

  const entries: LeaderboardEntry[] = users
    .filter((u) => !u.disabled && u.publicProfile)
    .map((u) => {
      const p = progressMap.get(u.id);
      return {
        id: u.id,
        name: u.name,
        image: u.image,
        xp: p?.xp ?? 0,
        streak: p ? activeStreak(p.streak, today) : 0,
        lessonsDone: p?.lessonsDone.length ?? 0,
      };
    });

  const byXp = [...entries].sort((a, b) => b.xp - a.xp || b.lessonsDone - a.lessonsDone).slice(0, 20);
  const byStreak = [...entries].sort((a, b) => b.streak - a.streak || b.xp - a.xp).slice(0, 20);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Bảng xếp hạng</span> 🏆
        </h1>
        <p className="mt-2 text-sm text-muted">
          Top 20 học viên dẫn đầu theo điểm Rank PvP (Elo), tổng XP và chuỗi ngày học.
        </p>
      </div>
      <LeaderboardClient byXp={byXp} byStreak={byStreak} byRank={byRank} />
    </div>
  );
}
