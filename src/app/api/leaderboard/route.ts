import { NextResponse } from "next/server";
import { todayKey } from "@/lib/dates";
import { activeStreak } from "@/lib/streak";
import { listAllProgress } from "@/server/repos/progress";
import { listUsers } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export interface LeaderboardEntry {
  id: string;
  name: string;
  image: string | null;
  xp: number;
  streak: number;
  lessonsDone: number;
}

export async function GET() {
  const [users, progressList] = await Promise.all([
    listUsers().catch((err) => {
      console.error("[api/leaderboard] listUsers failed:", err);
      return [];
    }),
    listAllProgress().catch((err) => {
      console.error("[api/leaderboard] listAllProgress failed:", err);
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

  return NextResponse.json({ byXp, byStreak });
}
