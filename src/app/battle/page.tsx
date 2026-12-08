import type { Metadata } from "next";
import { ArenaGame } from "@/components/battle/ArenaGame";
import { allLessonWords, getLessonsByLevel } from "@/data";
import { LEVEL_IDS } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import { getPlayerPvpStats } from "@/server/repos/pvp";
import { getPublicPvpRankings } from "@/server/repos/rankings-view";
import type { CefrLevel, VocabWord } from "@/types/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đấu trí từ vựng PvP & Xếp hạng — Arena",
};

export default async function BattlePage() {
  const wordsByLevel = Object.fromEntries(
    LEVEL_IDS.map((level) => [level, getLessonsByLevel(level).flatMap((l) => l.words)]),
  ) as Record<CefrLevel, VocabWord[]>;

  const [user, topRankings] = await Promise.all([
    getCurrentUser().catch((err) => {
      console.error("[battle] getCurrentUser failed:", err);
      return null;
    }),
    getPublicPvpRankings(6).catch((err) => {
      console.error("[battle] getPublicPvpRankings failed:", err);
      return [];
    }),
  ]);
  const myPvpStats = user
    ? await getPlayerPvpStats(user.id).catch((err) => {
        console.error("[battle] getPlayerPvpStats failed:", err);
        return null;
      })
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Đấu trí từ vựng</span> ⚔️
        </h1>
        <p className="mt-2 text-sm text-muted">
          Đấu với máy hoặc ghép trận <strong>PvP 1v1 leo Rank Elo</strong>. Mỗi câu chỉ chọn 1 lần — rời tab bị chấm
          sai, quá 3 lần tự động xử thua!
        </p>
      </div>
      <ArenaGame
        wordsByLevel={wordsByLevel}
        allWords={allLessonWords}
        user={user}
        myPvpStats={myPvpStats}
        topRankings={topRankings}
      />
    </div>
  );
}
