import type { SupabaseClient } from "@supabase/supabase-js";
import type { HeroId } from "@/components/battle/types";
import type { CefrLevel } from "@/types/content";
import { settleMatchRating } from "../repos/pvp";
import { throwIfDbError } from "../storage/supabase";
import type { EngineResult, QuestionFactory } from "./engine";
import {
  applyForfeit,
  applyJoinWaiting,
  applySubmitAnswer,
  applySyncTimers,
  applyTabSwitch,
  createStartedMatch,
  createWaitingMatch,
  generateRoomCode,
  hasPlayer,
  PVP_TOTAL_ROUNDS,
  WAITING_TTL_MS,
  type TransitionResult,
} from "./rules";
import type { PvpMatch, PvpParticipantInput } from "./types";

interface MatchRow {
  id: string;
  state: PvpMatch;
  version: number;
}

interface QueueRow {
  user_id: string;
  level: CefrLevel;
  rating: number;
  hero_id: HeroId;
  name: string;
  image: string | null;
  joined_at: string;
}

const MAX_RETRIES = 4;

/**
 * Kho lưu trữ PvP 1v1 trên Supabase Postgres (an toàn đa instance trên Vercel serverless).
 * Dùng khóa lạc quan (`version`) để 2 người bấm đáp án cùng 1 mili-giây không bao giờ ghi đè nhau.
 */
export class SupabasePvpStore {
  private readonly sb: SupabaseClient;
  private readonly makeQuestions: QuestionFactory;

  constructor(sb: SupabaseClient, makeQuestions: QuestionFactory) {
    this.sb = sb;
    this.makeQuestions = makeQuestions;
  }

  private async findActiveMatchForUser(userId: string): Promise<MatchRow | null> {
    const cutoff = new Date(Date.now() - WAITING_TTL_MS).toISOString();
    const { data, error } = await this.sb
      .from("pvp_matches")
      .select("id, state, version")
      .in("status", ["waiting", "countdown", "active"])
      .or(`player_a_id.eq.${userId},player_b_id.eq.${userId}`)
      .gte("updated_at", cutoff)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    throwIfDbError(error, "pvp_matches.findActive");
    return (data as MatchRow | null) ?? null;
  }

  private async persistUpdate(match: PvpMatch, expectedVersion: number): Promise<boolean> {
    const { data, error } = await this.sb
      .from("pvp_matches")
      .update({
        room_code: match.roomCode,
        status: match.status,
        player_b_id: match.players[1]?.userId ?? null,
        state: match,
        version: expectedVersion + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", match.id)
      .eq("version", expectedVersion)
      .select("id");
    throwIfDbError(error, "pvp_matches.update");
    return Boolean(data && data.length > 0);
  }

  private async mutateMatch(matchId: string, mutate: (match: PvpMatch, now: number) => TransitionResult): Promise<EngineResult> {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const { data, error } = await this.sb
        .from("pvp_matches")
        .select("id, state, version")
        .eq("id", matchId)
        .maybeSingle();
      throwIfDbError(error, "pvp_matches.read");
      if (!data) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };

      const row = data as MatchRow;
      const match = structuredClone(row.state);
      const res = mutate(match, Date.now());
      if (!res.ok) return res;

      if (!res.changed) {
        await this.ensureSettled(match, row.version);
        return { ok: true, match, justFinished: false };
      }

      const saved = await this.persistUpdate(match, row.version);
      if (saved) {
        if (match.status === "finished") {
          await this.ensureSettled(match, row.version + 1);
        }
        return { ok: true, match, justFinished: res.justFinished };
      }
    }
    return { ok: false, status: 409, error: "Xung đột đồng bộ lượt đấu, vui lòng thử lại." };
  }

  private async ensureSettled(match: PvpMatch, currentVersion: number): Promise<void> {
    if (match.status !== "finished" || match.ratingSettled || !match.players[1]) return;
    const summary = await settleMatchRating({
      matchId: match.id,
      level: match.level,
      playerAId: match.players[0].userId,
      playerBId: match.players[1].userId,
      winnerId: match.winnerId,
      endReason: match.endReason ?? "rounds",
    });
    match.ratingSettled = true;
    match.ratingSummary = summary;
    await this.persistUpdate(match, currentVersion);
  }

  async getQueueStatus(userId: string) {
    const active = await this.findActiveMatchForUser(userId);
    const { count } = await this.sb.from("pvp_queue").select("user_id", { count: "exact", head: true });
    if (active) {
      return { queued: false, level: active.state.level, queueSize: count ?? 0, matchId: active.id };
    }
    const { data: entry } = await this.sb
      .from("pvp_queue")
      .select("level")
      .eq("user_id", userId)
      .maybeSingle();
    return {
      queued: Boolean(entry),
      level: (entry?.level as CefrLevel | undefined) ?? null,
      queueSize: count ?? 0,
      matchId: null,
    };
  }

  async joinQueue(
    player: PvpParticipantInput,
    level: CefrLevel,
  ): Promise<{ status: "matched"; match: PvpMatch } | { status: "queued"; position: number }> {
    const existing = await this.findActiveMatchForUser(player.userId);
    if (existing) return { status: "matched", match: existing.state };

    const staleCutoff = new Date(Date.now() - WAITING_TTL_MS).toISOString();
    await this.sb.from("pvp_queue").delete().lt("joined_at", staleCutoff);

    const { data: rows, error } = await this.sb
      .from("pvp_queue")
      .select("*")
      .eq("level", level)
      .neq("user_id", player.userId)
      .limit(20);
    throwIfDbError(error, "pvp_queue.scan");

    const candidates = ((rows ?? []) as QueueRow[]).sort(
      (a, b) => Math.abs(a.rating - player.rating) - Math.abs(b.rating - player.rating),
    );

    for (const candidate of candidates) {
      // Xoá nguyên tử đối thủ khỏi hàng chờ — chỉ 1 request xoá được mới ghép thành công!
      const { data: claimed } = await this.sb
        .from("pvp_queue")
        .delete()
        .eq("user_id", candidate.user_id)
        .select("user_id");
      if (!claimed || claimed.length === 0) continue;

      await this.sb.from("pvp_queue").delete().eq("user_id", player.userId);
      const opponent: PvpParticipantInput = {
        userId: candidate.user_id,
        name: candidate.name,
        image: candidate.image,
        rating: candidate.rating,
        heroId: candidate.hero_id,
      };
      const match = createStartedMatch(
        opponent,
        player,
        level,
        this.makeQuestions(level, PVP_TOTAL_ROUNDS),
        Date.now(),
      );
      const { error: insErr } = await this.sb.from("pvp_matches").insert({
        id: match.id,
        room_code: null,
        level: match.level,
        status: match.status,
        player_a_id: opponent.userId,
        player_b_id: player.userId,
        state: match,
        version: 1,
      });
      throwIfDbError(insErr, "pvp_matches.insertMatched");
      return { status: "matched", match };
    }

    const { error: upErr } = await this.sb.from("pvp_queue").upsert({
      user_id: player.userId,
      level,
      rating: player.rating,
      hero_id: player.heroId,
      name: player.name,
      image: player.image,
      joined_at: new Date().toISOString(),
    });
    throwIfDbError(upErr, "pvp_queue.upsert");

    const { count } = await this.sb
      .from("pvp_queue")
      .select("user_id", { count: "exact", head: true })
      .eq("level", level);
    return { status: "queued", position: count ?? 1 };
  }

  async leaveQueue(userId: string): Promise<void> {
    await this.sb.from("pvp_queue").delete().eq("user_id", userId);
  }

  async createRoom(host: PvpParticipantInput, level: CefrLevel): Promise<PvpMatch> {
    await this.leaveQueue(host.userId);
    const prev = await this.findActiveMatchForUser(host.userId);
    if (prev) {
      if (prev.state.status === "waiting") {
        await this.sb.from("pvp_matches").delete().eq("id", prev.id);
      } else {
        return prev.state;
      }
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateRoomCode();
      const match = createWaitingMatch(host, level, code, this.makeQuestions(level, PVP_TOTAL_ROUNDS), Date.now());
      const { error } = await this.sb.from("pvp_matches").insert({
        id: match.id,
        room_code: code,
        level: match.level,
        status: match.status,
        player_a_id: host.userId,
        player_b_id: null,
        state: match,
        version: 1,
      });
      if (!error) return match;
      if (error.code !== "23505") throwIfDbError(error, "pvp_matches.createRoom");
    }
    throw new Error("Không thể tạo mã phòng duy nhất, vui lòng thử lại.");
  }

  async joinRoom(codeRaw: string, guest: PvpParticipantInput): Promise<EngineResult> {
    const code = codeRaw.trim().toUpperCase();
    const { data, error } = await this.sb
      .from("pvp_matches")
      .select("id")
      .eq("room_code", code)
      .eq("status", "waiting")
      .maybeSingle();
    throwIfDbError(error, "pvp_matches.findByCode");
    if (!data) return { ok: false, status: 404, error: "Không tìm thấy phòng với mã này." };

    await this.leaveQueue(guest.userId);
    return this.mutateMatch(data.id as string, (match, now) => applyJoinWaiting(match, guest, now));
  }

  async getMatch(matchId: string, viewerId: string): Promise<EngineResult> {
    return this.mutateMatch(matchId, (match, now) => {
      if (!hasPlayer(match, viewerId)) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };
      const { changed, justFinished } = applySyncTimers(match, now);
      return { ok: true, changed, justFinished };
    });
  }

  async submitAnswer(matchId: string, userId: string, round: number, optionIndex: number): Promise<EngineResult> {
    return this.mutateMatch(matchId, (match, now) => applySubmitAnswer(match, userId, round, optionIndex, now));
  }

  async reportTabSwitch(matchId: string, userId: string): Promise<EngineResult> {
    return this.mutateMatch(matchId, (match, now) => applyTabSwitch(match, userId, now));
  }

  async forfeit(matchId: string, userId: string): Promise<EngineResult & { cancelled?: boolean }> {
    const { data } = await this.sb
      .from("pvp_matches")
      .select("id, state")
      .eq("id", matchId)
      .maybeSingle();
    if (!data) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };
    const st = data.state as PvpMatch;
    if (!hasPlayer(st, userId)) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };
    if (st.status === "waiting") {
      await this.sb.from("pvp_matches").delete().eq("id", matchId);
      return { ok: true, match: st, justFinished: false, cancelled: true };
    }
    return this.mutateMatch(matchId, (match, now) => applyForfeit(match, userId, now));
  }
}
