/** Hệ thống tính điểm xếp hạng PvP (chuẩn Elo) & bậc Rank. */

export const INITIAL_RATING = 1000;
export const MIN_RATING = 0;

export interface RankTier {
  id: "bronze" | "silver" | "gold" | "platinum" | "diamond" | "master";
  name: string;
  minRp: number;
  icon: string;
  badgeClass: string;
}

export const RANK_TIERS: RankTier[] = [
  { id: "master", name: "Cao Thủ", minRp: 1800, icon: "👑", badgeClass: "bg-rose-400 text-white" },
  { id: "diamond", name: "Kim Cương", minRp: 1600, icon: "💎", badgeClass: "bg-cyan-300 text-zinc-950" },
  { id: "platinum", name: "Bạch Kim", minRp: 1400, icon: "🛡️", badgeClass: "bg-emerald-300 text-zinc-950" },
  { id: "gold", name: "Vàng", minRp: 1200, icon: "🥇", badgeClass: "bg-amber-300 text-zinc-950" },
  { id: "silver", name: "Bạc", minRp: 1000, icon: "🥈", badgeClass: "bg-slate-200 text-zinc-950" },
  { id: "bronze", name: "Đồng", minRp: 0, icon: "🥉", badgeClass: "bg-orange-200 text-zinc-950" },
];

export function getRankTier(rating: number): RankTier {
  for (const tier of RANK_TIERS) {
    if (rating >= tier.minRp) return tier;
  }
  return RANK_TIERS[RANK_TIERS.length - 1];
}

export type MatchOutcome = "a" | "b" | "draw";

export interface EloResult {
  nextA: number;
  nextB: number;
  deltaA: number;
  deltaB: number;
}

/**
 * Tính điểm Elo mới sau một trận PvP 1v1.
 * K = 32 cho người chơi mới (< 20 trận) và 24 cho người chơi kỳ cựu.
 */
export function computeElo(
  ratingA: number,
  ratingB: number,
  outcome: MatchOutcome,
  gamesA = 0,
  gamesB = 0,
): EloResult {
  const expectedA = 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;
  const scoreA = outcome === "a" ? 1 : outcome === "draw" ? 0.5 : 0;
  const scoreB = 1 - scoreA;

  const kA = gamesA < 20 ? 32 : 24;
  const kB = gamesB < 20 ? 32 : 24;

  let rawDeltaA = Math.round(kA * (scoreA - expectedA));
  let rawDeltaB = Math.round(kB * (scoreB - expectedB));

  // Luôn thưởng ít nhất +5 RP cho người thắng để tạo động lực leo rank
  if (outcome === "a" && rawDeltaA < 5) rawDeltaA = 5;
  if (outcome === "b" && rawDeltaB < 5) rawDeltaB = 5;

  const nextA = Math.max(MIN_RATING, ratingA + rawDeltaA);
  const nextB = Math.max(MIN_RATING, ratingB + rawDeltaB);

  return {
    nextA,
    nextB,
    deltaA: nextA - ratingA,
    deltaB: nextB - ratingB,
  };
}
