import crypto from "node:crypto";
import {
  ARENA_FLAT_DAMAGE,
  ARENA_MAX_HP,
  ARENA_TOTAL_ROUNDS,
  computeHeroStrike,
  HERO_BY_ID,
} from "../../components/battle/battle-data";
import { evaluateTabPenalty, MAX_TAB_WARNINGS } from "../../lib/anti-cheat";
import type { QuizQuestion } from "../../lib/quiz";
import type { CefrLevel } from "../../types/content";
import type {
  PublicPvpMatch,
  PublicPvpPlayer,
  PvpMatch,
  PvpParticipantInput,
  PvpPlayerState,
} from "./types";

export const PVP_MAX_HP = ARENA_MAX_HP;
export const PVP_TOTAL_ROUNDS = ARENA_TOTAL_ROUNDS;
export const PVP_ROUND_SECONDS = 10;
export const COUNTDOWN_MS = 1600;
export const ROUND_TRANSITION_MS = 1050;
export const TAB_PENALTY_DAMAGE = ARENA_FLAT_DAMAGE;
export const TAB_DEBOUNCE_MS = 350;
export const WAITING_TTL_MS = 10 * 60 * 1000;
export const FINISHED_TTL_MS = 30 * 60 * 1000;

export interface ActionError {
  ok: false;
  status: number;
  error: string;
}

export interface TransitionOk {
  ok: true;
  changed: boolean;
  justFinished: boolean;
}

export type TransitionResult = TransitionOk | ActionError;

export function makePlayer(input: PvpParticipantInput, now: number): PvpPlayerState {
  return {
    userId: input.userId,
    name: input.name,
    image: input.image,
    rating: input.rating,
    heroId: input.heroId,
    hp: PVP_MAX_HP,
    maxHp: PVP_MAX_HP,
    combo: 0,
    hits: 0,
    tabSwitches: 0,
    lastTabReportAt: 0,
    answers: {},
    connectedAt: now,
  };
}

export function generateRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // bỏ O/0/I/1 tránh nhầm
  let code = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  return code;
}

export function createWaitingMatch(
  host: PvpParticipantInput,
  level: CefrLevel,
  roomCode: string,
  questions: QuizQuestion[],
  now: number,
): PvpMatch {
  return {
    id: crypto.randomUUID(),
    roomCode,
    level,
    status: "waiting",
    createdAt: now,
    countdownEndsAt: 0,
    startedAt: 0,
    finishedAt: null,
    round: 0,
    roundStartedAt: 0,
    roundAdvanceAt: null,
    roundWinnerId: null,
    roundSeconds: PVP_ROUND_SECONDS,
    questions,
    players: [makePlayer(host, now), null],
    winnerId: null,
    endReason: null,
    lastEvent: null,
    eventSeq: 0,
    ratingSummary: null,
    ratingSettled: false,
  };
}

export function createStartedMatch(
  a: PvpParticipantInput,
  b: PvpParticipantInput,
  level: CefrLevel,
  questions: QuizQuestion[],
  now: number,
  roomCode: string | null = null,
): PvpMatch {
  return {
    id: crypto.randomUUID(),
    roomCode,
    level,
    status: "countdown",
    createdAt: now,
    countdownEndsAt: now + COUNTDOWN_MS,
    startedAt: now + COUNTDOWN_MS,
    finishedAt: null,
    round: 0,
    roundStartedAt: now + COUNTDOWN_MS,
    roundAdvanceAt: null,
    roundWinnerId: null,
    roundSeconds: PVP_ROUND_SECONDS,
    questions,
    players: [makePlayer(a, now), makePlayer(b, now)],
    winnerId: null,
    endReason: null,
    lastEvent: null,
    eventSeq: 0,
    ratingSummary: null,
    ratingSettled: false,
  };
}

export function hasPlayer(match: PvpMatch, userId: string): boolean {
  return match.players[0].userId === userId || match.players[1]?.userId === userId;
}

export function pairFor(
  match: PvpMatch,
  userId: string,
): { me: PvpPlayerState; opponent: PvpPlayerState | null; isA: boolean } | null {
  if (match.players[0].userId === userId) {
    return { me: match.players[0], opponent: match.players[1], isA: true };
  }
  if (match.players[1]?.userId === userId) {
    return { me: match.players[1], opponent: match.players[0], isA: false };
  }
  return null;
}

function markFinished(match: PvpMatch, winnerId: string | null, reason: PvpMatch["endReason"], now: number): void {
  if (match.status === "finished") return;
  match.status = "finished";
  match.winnerId = winnerId;
  match.endReason = reason;
  match.finishedAt = now;
}

/** Đồng bộ đếm ngược, hết giờ câu hỏi & chuyển lượt. */
export function applySyncTimers(match: PvpMatch, now: number): { changed: boolean; justFinished: boolean } {
  let changed = false;
  if (match.status === "countdown" && now >= match.countdownEndsAt) {
    match.status = "active";
    match.roundStartedAt = match.countdownEndsAt;
    match.roundAdvanceAt = null;
    changed = true;
  }

  if (match.status !== "active") return { changed, justFinished: false };
  const [a, b] = match.players;
  if (!b) return { changed, justFinished: false };

  const r = match.round;
  const roundDeadline = match.roundStartedAt + match.roundSeconds * 1000;

  if (now >= roundDeadline) {
    if (!a.answers[r]) {
      a.answers[r] = { picked: null, correct: false, reason: "timeout", at: roundDeadline };
      a.combo = 0;
      changed = true;
    }
    if (!b.answers[r]) {
      b.answers[r] = { picked: null, correct: false, reason: "timeout", at: roundDeadline };
      b.combo = 0;
      changed = true;
    }
    if (match.roundAdvanceAt === null) {
      match.roundAdvanceAt = roundDeadline + 500;
      changed = true;
    }
  }

  if (match.roundAdvanceAt !== null && now >= match.roundAdvanceAt) {
    if (match.round + 1 >= match.questions.length) {
      const winnerId =
        a.hp > b.hp
          ? a.userId
          : b.hp > a.hp
            ? b.userId
            : a.hits > b.hits
              ? a.userId
              : b.hits > a.hits
                ? b.userId
                : null;
      markFinished(match, winnerId, "rounds", now);
      return { changed: true, justFinished: true };
    }
    match.round += 1;
    match.roundStartedAt = now;
    match.roundAdvanceAt = null;
    match.roundWinnerId = null;
    changed = true;
  }

  return { changed, justFinished: false };
}

export function applyJoinWaiting(match: PvpMatch, guest: PvpParticipantInput, now: number): TransitionResult {
  if (match.players[0].userId === guest.userId) {
    return { ok: true, changed: false, justFinished: false };
  }
  if (match.status !== "waiting" || match.players[1] !== null) {
    return { ok: false, status: 409, error: "Phòng này đã đủ 2 người chơi." };
  }
  match.players[1] = makePlayer(guest, now);
  match.status = "countdown";
  match.countdownEndsAt = now + COUNTDOWN_MS;
  match.startedAt = match.countdownEndsAt;
  match.roundStartedAt = match.countdownEndsAt;
  match.roomCode = null;
  return { ok: true, changed: true, justFinished: false };
}

export function applySubmitAnswer(
  match: PvpMatch,
  userId: string,
  round: number,
  optionIndex: number,
  now: number,
  _random: () => number = Math.random,
): TransitionResult {
  void _random;
  const pair = pairFor(match, userId);
  if (!pair) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };

  const synced = applySyncTimers(match, now);
  if (match.status !== "active") {
    return { ok: false, status: 409, error: "Trận đấu chưa sẵn sàng hoặc đã kết thúc." };
  }
  if (round !== match.round) {
    return { ok: false, status: 409, error: "Câu hỏi này đã qua lượt." };
  }
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
    return { ok: false, status: 400, error: "Lựa chọn không hợp lệ." };
  }

  const { me, opponent } = pair;
  if (match.roundWinnerId) {
    return { ok: false, status: 409, error: "Câu này đã có người trả lời đúng trước và giành quyền tấn công!" };
  }
  if (me.answers[round]) {
    return { ok: false, status: 409, error: "Bạn chỉ được chọn đáp án 1 lần cho mỗi câu hỏi." };
  }

  const question = match.questions[round];
  if (!question || !opponent) {
    return { ok: false, status: 409, error: "Không tìm thấy câu hỏi." };
  }

  const isCorrect = optionIndex === question.answerIndex;
  me.answers[round] = { picked: optionIndex, correct: isCorrect, reason: "choice", at: now };

  if (isCorrect) {
    // Người trả lời đúng ĐẦU TIÊN giành toàn quyền tấn công ở câu hỏi này!
    match.roundWinnerId = me.userId;
    me.combo += 1;
    me.hits += 1;
    opponent.combo = 0;

    const hero = HERO_BY_ID[me.heroId];
    const strike = computeHeroStrike(hero);
    opponent.hp = Math.max(0, opponent.hp - strike.damage);

    match.eventSeq += 1;
    match.lastEvent = {
      seq: match.eventSeq,
      round,
      attackerId: me.userId,
      defenderId: opponent.userId,
      heroId: me.heroId,
      damage: strike.damage,
      heal: 0,
      isCrit: false,
      reason: "hit",
      message: `⚡ ${me.name} trả lời đúng trước! ${strike.label}`,
      at: now,
    };

    if (opponent.hp <= 0) {
      markFinished(match, me.userId, "ko", now);
      return { ok: true, changed: true, justFinished: true };
    }

    // Khóa lượt ngay sau khi có người đáp đúng trước & chuyển sang câu tiếp theo
    match.roundAdvanceAt = now + ROUND_TRANSITION_MS;
    return { ok: true, changed: true, justFinished: synced.justFinished };
  }

  // Trả lời sai: mất chuỗi combo, đối thủ vẫn còn quyền trả lời câu này
  me.combo = 0;

  if (opponent.answers[round] && match.roundAdvanceAt === null) {
    match.roundAdvanceAt = now + ROUND_TRANSITION_MS;
  }

  return { ok: true, changed: true, justFinished: synced.justFinished };
}

export function applyTabSwitch(match: PvpMatch, userId: string, now: number): TransitionResult {
  const pair = pairFor(match, userId);
  if (!pair || !pair.opponent) return { ok: false, status: 403, error: "Không thể ghi nhận vi phạm." };

  const synced = applySyncTimers(match, now);
  if (match.status !== "active") {
    return { ok: true, changed: synced.changed, justFinished: synced.justFinished };
  }

  const { me, opponent } = pair;
  if (now - me.lastTabReportAt < TAB_DEBOUNCE_MS) {
    return { ok: true, changed: synced.changed, justFinished: synced.justFinished };
  }
  me.lastTabReportAt = now;
  me.tabSwitches += 1;
  me.combo = 0;

  const r = match.round;
  if (!me.answers[r]) {
    me.answers[r] = { picked: null, correct: false, reason: "tab_switch", at: now };
  }

  if (evaluateTabPenalty(me.tabSwitches) === "forfeit") {
    me.hp = 0;
    match.eventSeq += 1;
    match.lastEvent = {
      seq: match.eventSeq,
      round: r,
      attackerId: opponent.userId,
      defenderId: me.userId,
      heroId: opponent.heroId,
      damage: 999,
      heal: 0,
      isCrit: false,
      reason: "tab_forfeit",
      message: `🚫 ${me.name} bị xử thua vì rời cửa sổ quá ${MAX_TAB_WARNINGS} lần!`,
      at: now,
    };
    markFinished(match, opponent.userId, "tab_cheat", now);
    return { ok: true, changed: true, justFinished: true };
  }

  me.hp = Math.max(0, me.hp - TAB_PENALTY_DAMAGE);
  match.eventSeq += 1;
  match.lastEvent = {
    seq: match.eventSeq,
    round: r,
    attackerId: opponent.userId,
    defenderId: me.userId,
    heroId: opponent.heroId,
    damage: TAB_PENALTY_DAMAGE,
    heal: 0,
    isCrit: false,
    reason: "tab_penalty",
    message: `⚠️ ${me.name} chuyển tab (${me.tabSwitches}/${MAX_TAB_WARNINGS}) — chấm sai câu này (-${TAB_PENALTY_DAMAGE} HP)!`,
    at: now,
  };

  if (me.hp <= 0) {
    markFinished(match, opponent.userId, "ko", now);
    return { ok: true, changed: true, justFinished: true };
  }

  if (opponent.answers[r] && match.roundAdvanceAt === null) {
    match.roundAdvanceAt = now + ROUND_TRANSITION_MS;
  }

  return { ok: true, changed: true, justFinished: false };
}

export function applyForfeit(match: PvpMatch, userId: string, now: number): TransitionResult {
  const pair = pairFor(match, userId);
  if (!pair) return { ok: false, status: 403, error: "Bạn không thuộc trận đấu này." };
  if (match.status === "finished" || !pair.opponent) {
    return { ok: true, changed: false, justFinished: false };
  }
  pair.me.hp = 0;
  match.eventSeq += 1;
  match.lastEvent = {
    seq: match.eventSeq,
    round: match.round,
    attackerId: pair.opponent.userId,
    defenderId: pair.me.userId,
    heroId: pair.opponent.heroId,
    damage: 0,
    heal: 0,
    isCrit: false,
    reason: "forfeit",
    message: `🏳️ ${pair.me.name} đã đầu hàng.`,
    at: now,
  };
  markFinished(match, pair.opponent.userId, "forfeit", now);
  return { ok: true, changed: true, justFinished: true };
}

/** Chuyển trận đấu sang góc nhìn an toàn cho client (GIẤU `answerIndex` khi chưa trả lời!). */
export function toPublicMatch(match: PvpMatch, viewerId: string, now: number = Date.now()): PublicPvpMatch {
  const pair = pairFor(match, viewerId);
  if (!pair) throw new Error("Viewer không thuộc trận đấu");

  const { me, opponent, isA } = pair;
  const myAnswer = me.answers[match.round] ?? null;
  const roundWinnerId = match.roundWinnerId ?? null;
  const rawQ =
    match.status === "active" || match.status === "finished" ? match.questions[match.round] ?? null : null;
  const revealAnswer = Boolean(myAnswer) || Boolean(roundWinnerId) || match.status === "finished";

  const mapPlayer = (p: PvpPlayerState, playerIsA: boolean): PublicPvpPlayer => ({
    userId: p.userId,
    name: p.name,
    image: p.image,
    rating: p.rating,
    heroId: p.heroId,
    hp: p.hp,
    maxHp: p.maxHp,
    combo: p.combo,
    hits: p.hits,
    tabSwitches: p.tabSwitches,
    answeredCurrent: Boolean(p.answers[match.round]),
    ratingDelta: match.ratingSummary ? (playerIsA ? match.ratingSummary.deltaA : match.ratingSummary.deltaB) : null,
    newRating: match.ratingSummary ? (playerIsA ? match.ratingSummary.ratingA : match.ratingSummary.ratingB) : null,
  });

  const elapsedMs =
    match.status === "active"
      ? Math.max(0, now - match.startedAt)
      : match.status === "finished" && match.finishedAt && match.startedAt
        ? Math.max(0, match.finishedAt - match.startedAt)
        : 0;

  const roundTimeLeft =
    match.status === "active"
      ? Math.max(0, Number(((match.roundStartedAt + match.roundSeconds * 1000 - now) / 1000).toFixed(1)))
      : match.roundSeconds;

  return {
    id: match.id,
    roomCode: match.roomCode,
    level: match.level,
    status: match.status,
    serverNow: now,
    countdownLeftMs: match.status === "countdown" ? Math.max(0, match.countdownEndsAt - now) : 0,
    elapsedSeconds: Number((elapsedMs / 1000).toFixed(1)),
    round: match.round,
    totalRounds: match.questions.length,
    roundSeconds: match.roundSeconds,
    roundTimeLeft,
    roundWinnerId,
    question: rawQ
      ? {
          id: rawQ.id,
          kind: rawQ.kind,
          prompt: rawQ.prompt,
          hint: rawQ.hint,
          options: rawQ.options,
          answerIndex: revealAnswer ? rawQ.answerIndex : null,
        }
      : null,
    myAnswer,
    me: mapPlayer(me, isA),
    opponent: opponent ? mapPlayer(opponent, !isA) : null,
    winnerId: match.winnerId,
    endReason: match.endReason,
    lastEvent: match.lastEvent,
    maxTabWarnings: MAX_TAB_WARNINGS,
  };
}
