import type { HeroId } from "../../components/battle/types";
import type { QuizQuestion } from "../../lib/quiz";
import type { CefrLevel } from "../../types/content";

export type PvpStatus = "waiting" | "countdown" | "active" | "finished";

export type PvpEndReason = "ko" | "rounds" | "forfeit" | "tab_cheat" | null;

export type AnswerReason = "choice" | "timeout" | "tab_switch";

export interface PlayerRoundAnswer {
  picked: number | null;
  correct: boolean;
  reason: AnswerReason;
  at: number;
}

export interface PvpPlayerState {
  userId: string;
  name: string;
  image: string | null;
  rating: number;
  heroId: HeroId;
  hp: number;
  maxHp: number;
  combo: number;
  hits: number;
  tabSwitches: number;
  lastTabReportAt: number;
  answers: Record<number, PlayerRoundAnswer>;
  connectedAt: number;
}

export interface PvpEvent {
  seq: number;
  round: number;
  attackerId: string;
  defenderId: string;
  heroId: HeroId;
  damage: number;
  heal: number;
  isCrit: boolean;
  reason: "hit" | "tab_penalty" | "tab_forfeit" | "forfeit";
  message: string;
  at: number;
}

export interface PvpRatingSummary {
  ratingA: number;
  ratingB: number;
  deltaA: number;
  deltaB: number;
}

export interface PvpMatch {
  id: string;
  roomCode: string | null;
  level: CefrLevel;
  status: PvpStatus;
  createdAt: number;
  countdownEndsAt: number;
  startedAt: number;
  finishedAt: number | null;
  round: number;
  roundStartedAt: number;
  roundAdvanceAt: number | null;
  /** Người chơi trả lời đúng đầu tiên trong câu hiện tại và giành quyền tấn công (null nếu chưa ai đúng). */
  roundWinnerId: string | null;
  roundSeconds: number;
  questions: QuizQuestion[];
  players: [PvpPlayerState, PvpPlayerState | null];
  winnerId: string | null;
  endReason: PvpEndReason;
  lastEvent: PvpEvent | null;
  eventSeq: number;
  ratingSummary: PvpRatingSummary | null;
  ratingSettled: boolean;
}

export interface PvpParticipantInput {
  userId: string;
  name: string;
  image: string | null;
  rating: number;
  heroId: HeroId;
}

export interface PublicPvpPlayer {
  userId: string;
  name: string;
  image: string | null;
  rating: number;
  heroId: HeroId;
  hp: number;
  maxHp: number;
  combo: number;
  hits: number;
  tabSwitches: number;
  answeredCurrent: boolean;
  ratingDelta: number | null;
  newRating: number | null;
}

export interface PublicPvpQuestion {
  id: string;
  kind: QuizQuestion["kind"];
  prompt: string;
  hint: string | null;
  options: string[];
  /** Chỉ trả về sau khi người xem đã trả lời câu này hoặc trận đã kết thúc (chống gian lận!). */
  answerIndex: number | null;
}

export interface PublicPvpMatch {
  id: string;
  roomCode: string | null;
  level: CefrLevel;
  status: PvpStatus;
  serverNow: number;
  countdownLeftMs: number;
  elapsedSeconds: number;
  round: number;
  totalRounds: number;
  roundSeconds: number;
  roundTimeLeft: number;
  roundWinnerId: string | null;
  question: PublicPvpQuestion | null;
  myAnswer: PlayerRoundAnswer | null;
  me: PublicPvpPlayer;
  opponent: PublicPvpPlayer | null;
  winnerId: string | null;
  endReason: PvpEndReason;
  lastEvent: PvpEvent | null;
  maxTabWarnings: number;
}

export interface QueueEntry {
  player: PvpParticipantInput;
  level: CefrLevel;
  joinedAt: number;
}
