import path from "node:path";
import { computeElo, INITIAL_RATING, type MatchOutcome } from "@/lib/ranking";
import type { CefrLevel } from "@/types/content";
import { JsonFile, STORAGE_DIR } from "../storage/json-file";
import { getSupabase, throwIfDbError } from "../storage/supabase";

export interface PlayerPvpStats {
  rating: number;
  bestRating: number;
  wins: number;
  losses: number;
  draws: number;
  winStreak: number;
  updatedAt: string;
}

export interface PvpMatchRecord {
  matchId: string;
  level: CefrLevel;
  playerAId: string;
  playerBId: string;
  winnerId: string | null;
  endReason: string;
  deltaA: number;
  deltaB: number;
  finishedAt: string;
}

interface PvpDb {
  stats: Record<string, PlayerPvpStats>;
  history: PvpMatchRecord[];
}

interface StatsRow {
  user_id: string;
  rating: number;
  best_rating: number;
  wins: number;
  losses: number;
  draws: number;
  win_streak: number;
  updated_at: string;
}

const file = new JsonFile<PvpDb>(path.join(STORAGE_DIR, "pvp.json"), () => ({
  stats: {},
  history: [],
}));

function fromRow(row: StatsRow): PlayerPvpStats {
  return {
    rating: row.rating,
    bestRating: row.best_rating,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    winStreak: row.win_streak,
    updatedAt: row.updated_at,
  };
}

export function defaultPvpStats(): PlayerPvpStats {
  return {
    rating: INITIAL_RATING,
    bestRating: INITIAL_RATING,
    wins: 0,
    losses: 0,
    draws: 0,
    winStreak: 0,
    updatedAt: new Date(0).toISOString(),
  };
}

export async function getPlayerPvpStats(userId: string): Promise<PlayerPvpStats> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("pvp_stats")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    throwIfDbError(error, "pvp.getStats");
    return data ? fromRow(data as StatsRow) : defaultPvpStats();
  }
  const db = await file.read();
  return db.stats[userId] ?? defaultPvpStats();
}

export async function listAllPvpStats(): Promise<Record<string, PlayerPvpStats>> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("pvp_stats").select("*");
    throwIfDbError(error, "pvp.listStats");
    const map: Record<string, PlayerPvpStats> = {};
    for (const row of (data ?? []) as StatsRow[]) {
      map[row.user_id] = fromRow(row);
    }
    return map;
  }
  const db = await file.read();
  return db.stats;
}

export interface SettleInput {
  matchId: string;
  level: CefrLevel;
  playerAId: string;
  playerBId: string;
  winnerId: string | null;
  endReason: string;
}

export interface SettleOutput {
  ratingA: number;
  ratingB: number;
  deltaA: number;
  deltaB: number;
}

/** Cập nhật điểm Elo cho 2 người chơi (chống tính trùng nếu matchId đã ghi). */
export async function settleMatchRating(input: SettleInput): Promise<SettleOutput> {
  const sb = getSupabase();
  if (sb) {
    const [a, b] = await Promise.all([
      getPlayerPvpStats(input.playerAId),
      getPlayerPvpStats(input.playerBId),
    ]);

    const outcome: MatchOutcome =
      input.winnerId === input.playerAId ? "a" : input.winnerId === input.playerBId ? "b" : "draw";
    const gamesA = a.wins + a.losses + a.draws;
    const gamesB = b.wins + b.losses + b.draws;
    const elo = computeElo(a.rating, b.rating, outcome, gamesA, gamesB);
    const now = new Date().toISOString();

    // Chèn pvp_history trước — khóa chính match_id chặn hoàn toàn 2 serverless instance tính trùng!
    const { error: insertErr } = await sb.from("pvp_history").insert({
      match_id: input.matchId,
      level: input.level,
      player_a_id: input.playerAId,
      player_b_id: input.playerBId,
      winner_id: input.winnerId,
      end_reason: input.endReason,
      delta_a: elo.deltaA,
      delta_b: elo.deltaB,
      finished_at: now,
    });

    if (insertErr) {
      // Mã 23505 = unique_violation -> trận này đã được tính Elo trước đó
      if (insertErr.code === "23505") {
        const { data: existing } = await sb
          .from("pvp_history")
          .select("delta_a, delta_b")
          .eq("match_id", input.matchId)
          .maybeSingle();
        const [freshA, freshB] = await Promise.all([
          getPlayerPvpStats(input.playerAId),
          getPlayerPvpStats(input.playerBId),
        ]);
        return {
          ratingA: freshA.rating,
          ratingB: freshB.rating,
          deltaA: (existing?.delta_a as number | undefined) ?? 0,
          deltaB: (existing?.delta_b as number | undefined) ?? 0,
        };
      }
      throwIfDbError(insertErr, "pvp.insertHistory");
    }

    const { error: upsertErr } = await sb.from("pvp_stats").upsert([
      {
        user_id: input.playerAId,
        rating: elo.nextA,
        best_rating: Math.max(a.bestRating, elo.nextA),
        wins: a.wins + (outcome === "a" ? 1 : 0),
        losses: a.losses + (outcome === "b" ? 1 : 0),
        draws: a.draws + (outcome === "draw" ? 1 : 0),
        win_streak: outcome === "a" ? a.winStreak + 1 : 0,
        updated_at: now,
      },
      {
        user_id: input.playerBId,
        rating: elo.nextB,
        best_rating: Math.max(b.bestRating, elo.nextB),
        wins: b.wins + (outcome === "b" ? 1 : 0),
        losses: b.losses + (outcome === "a" ? 1 : 0),
        draws: b.draws + (outcome === "draw" ? 1 : 0),
        win_streak: outcome === "b" ? b.winStreak + 1 : 0,
        updated_at: now,
      },
    ]);
    throwIfDbError(upsertErr, "pvp.upsertStats");

    return {
      ratingA: elo.nextA,
      ratingB: elo.nextB,
      deltaA: elo.deltaA,
      deltaB: elo.deltaB,
    };
  }

  let output: SettleOutput = {
    ratingA: INITIAL_RATING,
    ratingB: INITIAL_RATING,
    deltaA: 0,
    deltaB: 0,
  };

  await file.update((db) => {
    const duplicate = db.history.find((h) => h.matchId === input.matchId);
    const a = db.stats[input.playerAId] ?? defaultPvpStats();
    const b = db.stats[input.playerBId] ?? defaultPvpStats();

    if (duplicate) {
      output = {
        ratingA: a.rating,
        ratingB: b.rating,
        deltaA: duplicate.deltaA,
        deltaB: duplicate.deltaB,
      };
      return;
    }

    const outcome: MatchOutcome =
      input.winnerId === input.playerAId ? "a" : input.winnerId === input.playerBId ? "b" : "draw";
    const gamesA = a.wins + a.losses + a.draws;
    const gamesB = b.wins + b.losses + b.draws;
    const elo = computeElo(a.rating, b.rating, outcome, gamesA, gamesB);
    const now = new Date().toISOString();

    db.stats[input.playerAId] = {
      rating: elo.nextA,
      bestRating: Math.max(a.bestRating, elo.nextA),
      wins: a.wins + (outcome === "a" ? 1 : 0),
      losses: a.losses + (outcome === "b" ? 1 : 0),
      draws: a.draws + (outcome === "draw" ? 1 : 0),
      winStreak: outcome === "a" ? a.winStreak + 1 : 0,
      updatedAt: now,
    };

    db.stats[input.playerBId] = {
      rating: elo.nextB,
      bestRating: Math.max(b.bestRating, elo.nextB),
      wins: b.wins + (outcome === "b" ? 1 : 0),
      losses: b.losses + (outcome === "a" ? 1 : 0),
      draws: b.draws + (outcome === "draw" ? 1 : 0),
      winStreak: outcome === "b" ? b.winStreak + 1 : 0,
      updatedAt: now,
    };

    db.history.unshift({
      matchId: input.matchId,
      level: input.level,
      playerAId: input.playerAId,
      playerBId: input.playerBId,
      winnerId: input.winnerId,
      endReason: input.endReason,
      deltaA: elo.deltaA,
      deltaB: elo.deltaB,
      finishedAt: now,
    });
    if (db.history.length > 200) db.history.length = 200;

    output = {
      ratingA: elo.nextA,
      ratingB: elo.nextB,
      deltaA: elo.deltaA,
      deltaB: elo.deltaB,
    };
  });

  return output;
}
