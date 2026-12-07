import { HERO_BY_ID } from "@/components/battle/battle-data";
import type { HeroId } from "@/components/battle/types";
import { allLessonWords, getLessonsByLevel } from "@/data";
import { LEVEL_IDS } from "@/lib/constants";
import { generateQuiz } from "@/lib/quiz";
import type { CefrLevel } from "@/types/content";
import type { SessionUser } from "@/types/user";
import { getPlayerPvpStats, settleMatchRating } from "../repos/pvp";
import { getSupabase } from "../storage/supabase";
import { PvpEngine, type EngineResult } from "./engine";
import { toPublicMatch } from "./rules";
import { SupabasePvpStore } from "./supabase-store";
import type { PublicPvpMatch, PvpMatch, PvpParticipantInput } from "./types";

const globalPvp = globalThis as unknown as {
  __pvpEngine?: PvpEngine;
  __pvpSbStore?: SupabasePvpStore;
};

function createLevelQuestions(level: CefrLevel, count: number) {
  const levelWords = getLessonsByLevel(level).flatMap((lesson) => lesson.words);
  return generateQuiz(levelWords, allLessonWords, count, ["en-vi", "vi-en"]);
}

function localEngine(): PvpEngine {
  return (globalPvp.__pvpEngine ??= new PvpEngine(createLevelQuestions));
}

function remoteStore(): SupabasePvpStore | null {
  const sb = getSupabase();
  if (!sb) return null;
  return (globalPvp.__pvpSbStore ??= new SupabasePvpStore(sb, createLevelQuestions));
}

export function parseLevel(raw: unknown): CefrLevel {
  const upper = typeof raw === "string" ? raw.toUpperCase() : "";
  return LEVEL_IDS.includes(upper as CefrLevel) ? (upper as CefrLevel) : "A1";
}

export function parseHeroId(raw: unknown): HeroId {
  if (typeof raw === "string" && raw in HERO_BY_ID) return raw as HeroId;
  return "knight";
}

export async function toParticipant(user: SessionUser, heroId: HeroId): Promise<PvpParticipantInput> {
  const stats = await getPlayerPvpStats(user.id);
  return {
    userId: user.id,
    name: user.name,
    image: user.image,
    rating: stats.rating,
    heroId,
  };
}

async function settleLocalIfNeeded(match: PvpMatch): Promise<void> {
  if (match.status !== "finished" || match.ratingSettled || !match.players[1]) return;
  match.ratingSettled = true;
  match.ratingSummary = await settleMatchRating({
    matchId: match.id,
    level: match.level,
    playerAId: match.players[0].userId,
    playerBId: match.players[1].userId,
    winnerId: match.winnerId,
    endReason: match.endReason ?? "rounds",
  });
}

export function publicView(match: PvpMatch, viewerId: string): PublicPvpMatch {
  return toPublicMatch(match, viewerId);
}

/**
 * Giao diện PvP thống nhất cho mọi API route:
 * - Có SUPABASE_URL -> chạy trên Supabase Postgres (đa instance serverless).
 * - Chưa có -> chạy trong RAM cục bộ (tiện test offline).
 */
export const pvpService = {
  async getQueueStatus(userId: string) {
    const sb = remoteStore();
    return sb ? sb.getQueueStatus(userId) : localEngine().getQueueStatus(userId);
  },
  async joinQueue(player: PvpParticipantInput, level: CefrLevel) {
    const sb = remoteStore();
    return sb ? sb.joinQueue(player, level) : localEngine().joinQueue(player, level);
  },
  async leaveQueue(userId: string) {
    const sb = remoteStore();
    if (sb) await sb.leaveQueue(userId);
    else localEngine().leaveQueue(userId);
  },
  async createRoom(host: PvpParticipantInput, level: CefrLevel) {
    const sb = remoteStore();
    return sb ? sb.createRoom(host, level) : localEngine().createRoom(host, level);
  },
  async joinRoom(code: string, guest: PvpParticipantInput): Promise<EngineResult> {
    const sb = remoteStore();
    return sb ? sb.joinRoom(code, guest) : localEngine().joinRoom(code, guest);
  },
  async getMatch(matchId: string, viewerId: string): Promise<EngineResult> {
    const sb = remoteStore();
    if (sb) return sb.getMatch(matchId, viewerId);
    const res = localEngine().getMatch(matchId, viewerId);
    if (res.ok && res.match.status === "finished") await settleLocalIfNeeded(res.match);
    return res;
  },
  async submitAnswer(matchId: string, userId: string, round: number, optionIndex: number): Promise<EngineResult> {
    const sb = remoteStore();
    if (sb) return sb.submitAnswer(matchId, userId, round, optionIndex);
    const res = localEngine().submitAnswer(matchId, userId, round, optionIndex);
    if (res.ok && res.match.status === "finished") await settleLocalIfNeeded(res.match);
    return res;
  },
  async reportTabSwitch(matchId: string, userId: string): Promise<EngineResult> {
    const sb = remoteStore();
    if (sb) return sb.reportTabSwitch(matchId, userId);
    const res = localEngine().reportTabSwitch(matchId, userId);
    if (res.ok && res.match.status === "finished") await settleLocalIfNeeded(res.match);
    return res;
  },
  async forfeit(matchId: string, userId: string): Promise<EngineResult & { cancelled?: boolean }> {
    const sb = remoteStore();
    if (sb) return sb.forfeit(matchId, userId);
    const res = localEngine().forfeit(matchId, userId);
    if (res.ok) {
      if (res.match.status === "waiting") return { ...res, cancelled: true };
      if (res.match.status === "finished") await settleLocalIfNeeded(res.match);
    }
    return res;
  },
};
