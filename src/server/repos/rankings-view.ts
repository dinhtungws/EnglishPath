import { getRankTier, type RankTier } from "@/lib/ranking";
import { defaultPvpStats, listAllPvpStats } from "./pvp";
import { listUsers } from "./users";

export interface PvpRankingRow {
  id: string;
  name: string;
  image: string | null;
  rating: number;
  bestRating: number;
  wins: number;
  losses: number;
  draws: number;
  winStreak: number;
  tier: RankTier;
}

export async function getPublicPvpRankings(limit = 20): Promise<PvpRankingRow[]> {
  const [users, allStats] = await Promise.all([listUsers(), listAllPvpStats()]);

  return users
    .filter((u) => !u.disabled && u.publicProfile)
    .map((u) => {
      const s = allStats[u.id] ?? defaultPvpStats();
      return {
        id: u.id,
        name: u.name,
        image: u.image,
        rating: s.rating,
        bestRating: s.bestRating,
        wins: s.wins,
        losses: s.losses,
        draws: s.draws,
        winStreak: s.winStreak,
        tier: getRankTier(s.rating),
      };
    })
    .sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.losses - b.losses)
    .slice(0, limit);
}
