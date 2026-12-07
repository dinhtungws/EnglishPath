import { isValidDayKey } from "./dates";
import { MAX_BOX } from "./srs";
import { createEmptyProgress, type Progress, type SrsCard } from "../types/progress";

/**
 * Kiểm tra và làm sạch dữ liệu tiến độ nhận từ client (không tin tưởng đầu vào).
 * Trả về null nếu cấu trúc sai nghiêm trọng.
 */

const MAX_XP = 10_000_000;
const MAX_WORDS = 20_000;
const MAX_DAYS = 800;
const ID_PATTERN = /^[a-z0-9:_-]{1,64}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function sanitizeCard(value: unknown): SrsCard | null {
  if (!isRecord(value)) return null;
  const box = toInt(value.box, 0, MAX_BOX);
  const seen = toInt(value.seen, 0, 1_000_000);
  const correct = toInt(value.correct, 0, 1_000_000);
  if (box === null || seen === null || correct === null) return null;
  if (typeof value.due !== "string" || !isValidDayKey(value.due)) return null;
  return { box, due: value.due, seen, correct: Math.min(correct, seen) };
}

export function sanitizeProgress(input: unknown): Progress | null {
  if (!isRecord(input) || input.version !== 1) return null;
  const result = createEmptyProgress();

  const xp = toInt(input.xp, 0, MAX_XP);
  if (xp === null) return null;
  result.xp = xp;

  if (isRecord(input.streak)) {
    const current = toInt(input.streak.current, 0, 100_000) ?? 0;
    const best = toInt(input.streak.best, 0, 100_000) ?? 0;
    const lastDay = typeof input.streak.lastDay === "string" && isValidDayKey(input.streak.lastDay) ? input.streak.lastDay : "";
    result.streak = { current, best: Math.max(best, current), lastDay };
  }

  if (isRecord(input.activity)) {
    for (const [day, count] of Object.entries(input.activity).slice(-MAX_DAYS)) {
      const value = toInt(count, 0, 100_000);
      if (isValidDayKey(day) && value !== null) result.activity[day] = value;
    }
  }

  if (isRecord(input.words)) {
    for (const [id, card] of Object.entries(input.words).slice(0, MAX_WORDS)) {
      const clean = sanitizeCard(card);
      if (ID_PATTERN.test(id) && clean) result.words[id] = clean;
    }
  }

  if (Array.isArray(input.lessonsDone)) {
    result.lessonsDone = [...new Set(input.lessonsDone.filter((id): id is string => typeof id === "string" && ID_PATTERN.test(id)))].slice(0, 500);
  }

  if (isRecord(input.grammar)) {
    for (const [slug, score] of Object.entries(input.grammar).slice(0, 200)) {
      if (!ID_PATTERN.test(slug) || !isRecord(score)) continue;
      const total = toInt(score.total, 1, 100);
      const best = toInt(score.best, 0, 100);
      if (total !== null && best !== null) result.grammar[slug] = { best: Math.min(best, total), total };
    }
  }

  result.updatedAt = new Date().toISOString();
  return result;
}
