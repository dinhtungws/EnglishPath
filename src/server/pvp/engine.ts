import type { QuizQuestion } from "../../lib/quiz";
import type { CefrLevel } from "../../types/content";
import {
  applyForfeit,
  applyJoinWaiting,
  applySubmitAnswer,
  applySyncTimers,
  applyTabSwitch,
  createStartedMatch,
  createWaitingMatch,
  FINISHED_TTL_MS,
  generateRoomCode,
  hasPlayer,
  PVP_TOTAL_ROUNDS,
  toPublicMatch,
  WAITING_TTL_MS,
  type ActionError,
} from "./rules";
import type { PublicPvpMatch, PvpMatch, PvpParticipantInput, QueueEntry } from "./types";

export type QuestionFactory = (level: CefrLevel, count: number) => QuizQuestion[];

export interface ActionSuccess {
  ok: true;
  match: PvpMatch;
  justFinished: boolean;
}

export type EngineResult = ActionSuccess | ActionError;

/** Bộ máy PvP 1v1 trong RAM (dùng cho chạy cục bộ offline & unit test). */
export class PvpEngine {
  private matches = new Map<string, PvpMatch>();
  private roomCodes = new Map<string, string>();
  private queue = new Map<string, QueueEntry>();
  private userMatch = new Map<string, string>();
  private readonly makeQuestions: QuestionFactory;
  private readonly now: () => number;
  private readonly random: () => number;

  constructor(
    makeQuestions: QuestionFactory,
    now: () => number = () => Date.now(),
    random: () => number = () => Math.random(),
  ) {
    this.makeQuestions = makeQuestions;
    this.now = now;
    this.random = random;
  }

  cleanup(): void {
    const t = this.now();
    for (const [id, match] of this.matches) {
      const expiredWaiting = match.status === "waiting" && t - match.createdAt > WAITING_TTL_MS;
      const expiredFinished =
        match.status === "finished" && match.finishedAt !== null && t - match.finishedAt > FINISHED_TTL_MS;
      if (expiredWaiting || expiredFinished) {
        if (match.roomCode) this.roomCodes.delete(match.roomCode);
        this.releaseUsers(match);
        this.matches.delete(id);
      }
    }
    for (const [uid, entry] of this.queue) {
      if (t - entry.joinedAt > WAITING_TTL_MS) this.queue.delete(uid);
    }
  }

  private releaseUsers(match: PvpMatch): void {
    for (const p of match.players) {
      if (p && this.userMatch.get(p.userId) === match.id) this.userMatch.delete(p.userId);
    }
  }

  getActiveMatchForUser(userId: string): PvpMatch | null {
    this.cleanup();
    const id = this.userMatch.get(userId);
    if (!id) return null;
    const match = this.matches.get(id);
    if (!match || match.status === "finished") {
      if (!match) this.userMatch.delete(userId);
      return null;
    }
    const { justFinished } = applySyncTimers(match, this.now());
    if (justFinished) this.releaseUsers(match);
    return match;
  }

  getQueueStatus(userId: string): {
    queued: boolean;
    level: CefrLevel | null;
    queueSize: number;
    matchId: string | null;
  } {
    this.cleanup();
    const active = this.getActiveMatchForUser(userId);
    if (active) return { queued: false, level: active.level, queueSize: this.queue.size, matchId: active.id };
    const entry = this.queue.get(userId);
    return { queued: Boolean(entry), level: entry?.level ?? null, queueSize: this.queue.size, matchId: null };
  }

  joinQueue(
    player: PvpParticipantInput,
    level: CefrLevel,
  ): { status: "matched"; match: PvpMatch } | { status: "queued"; position: number } {
    this.cleanup();
    const existing = this.getActiveMatchForUser(player.userId);
    if (existing) return { status: "matched", match: existing };

    const candidates = [...this.queue.values()]
      .filter((e) => e.level === level && e.player.userId !== player.userId)
      .sort((a, b) => Math.abs(a.player.rating - player.rating) - Math.abs(b.player.rating - player.rating));

    if (candidates.length > 0) {
      const opponent = candidates[0];
      this.queue.delete(opponent.player.userId);
      this.queue.delete(player.userId);
      const match = createStartedMatch(
        opponent.player,
        player,
        level,
        this.makeQuestions(level, PVP_TOTAL_ROUNDS),
        this.now(),
      );
      this.matches.set(match.id, match);
      this.userMatch.set(opponent.player.userId, match.id);
      this.userMatch.set(player.userId, match.id);
      return { status: "matched", match };
    }

    this.queue.set(player.userId, { player, level, joinedAt: this.now() });
    const count = [...this.queue.values()].filter((e) => e.level === level).length;
    return { status: "queued", position: count };
  }

  leaveQueue(userId: string): void {
    this.queue.delete(userId);
  }

  createRoom(host: PvpParticipantInput, level: CefrLevel): PvpMatch {
    this.cleanup();
    this.queue.delete(host.userId);

    const prev = this.getActiveMatchForUser(host.userId);
    if (prev && prev.status === "waiting") {
      if (prev.roomCode) this.roomCodes.delete(prev.roomCode);
      this.matches.delete(prev.id);
      this.userMatch.delete(host.userId);
    } else if (prev) {
      return prev;
    }

    let code = generateRoomCode();
    while (this.roomCodes.has(code)) code = generateRoomCode();

    const match = createWaitingMatch(host, level, code, this.makeQuestions(level, PVP_TOTAL_ROUNDS), this.now());
    this.matches.set(match.id, match);
    this.roomCodes.set(code, match.id);
    this.userMatch.set(host.userId, match.id);
    return match;
  }

  joinRoom(codeRaw: string, guest: PvpParticipantInput): EngineResult {
    this.cleanup();
    const code = codeRaw.trim().toUpperCase();
    const id = this.roomCodes.get(code);
    if (!id) return { ok: false, status: 404, error: "Không tìm thấy phòng với mã này." };

    const match = this.matches.get(id);
    if (!match) return { ok: false, status: 404, error: "Phòng không còn tồn tại." };

    const res = applyJoinWaiting(match, guest, this.now());
    if (!res.ok) return res;
    if (res.changed) {
      this.queue.delete(guest.userId);
      this.roomCodes.delete(code);
      this.userMatch.set(guest.userId, match.id);
    }
    return { ok: true, match, justFinished: false };
  }

  getMatch(matchId: string, viewerId: string): EngineResult {
    const match = this.matches.get(matchId);
    if (!match) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };
    if (!hasPlayer(match, viewerId)) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };
    const { justFinished } = applySyncTimers(match, this.now());
    if (justFinished) this.releaseUsers(match);
    return { ok: true, match, justFinished };
  }

  submitAnswer(matchId: string, userId: string, round: number, optionIndex: number): EngineResult {
    const match = this.matches.get(matchId);
    if (!match) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };
    const res = applySubmitAnswer(match, userId, round, optionIndex, this.now(), this.random);
    if (!res.ok) return res;
    if (res.justFinished) this.releaseUsers(match);
    return { ok: true, match, justFinished: res.justFinished };
  }

  reportTabSwitch(matchId: string, userId: string): EngineResult {
    const match = this.matches.get(matchId);
    if (!match) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };
    const res = applyTabSwitch(match, userId, this.now());
    if (!res.ok) return res;
    if (res.justFinished) this.releaseUsers(match);
    return { ok: true, match, justFinished: res.justFinished };
  }

  forfeit(matchId: string, userId: string): EngineResult {
    const match = this.matches.get(matchId);
    if (!match) return { ok: false, status: 404, error: "Không tìm thấy trận đấu." };
    if (!hasPlayer(match, userId)) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };
    if (match.status === "waiting") {
      if (match.roomCode) this.roomCodes.delete(match.roomCode);
      this.matches.delete(match.id);
      this.userMatch.delete(userId);
      return { ok: true, match, justFinished: false };
    }
    const res = applyForfeit(match, userId, this.now());
    if (!res.ok) return res;
    if (res.justFinished) this.releaseUsers(match);
    return { ok: true, match, justFinished: res.justFinished };
  }

  toPublicMatch(match: PvpMatch, viewerId: string): PublicPvpMatch {
    return toPublicMatch(match, viewerId, this.now());
  }
}
