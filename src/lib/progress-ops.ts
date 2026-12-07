import { XP } from "./constants";
import { reviewCard } from "./srs";
import { touchStreak } from "./streak";
import type { Progress } from "../types/progress";

/** Các phép cập nhật tiến độ thuần (không đổi object gốc) - dễ kiểm thử. */

function nowIso(): string {
  return new Date().toISOString();
}

/** Cộng XP và ghi nhận hoạt động của ngày (cập nhật chuỗi + heatmap). */
export function addActivity(progress: Progress, today: string, xp: number, actions = 1): Progress {
  return {
    ...progress,
    xp: progress.xp + xp,
    streak: touchStreak(progress.streak, today),
    activity: { ...progress.activity, [today]: (progress.activity[today] ?? 0) + actions },
    updatedAt: nowIso(),
  };
}

/** Ghi nhận một câu trả lời cho một từ (cập nhật SRS + XP khi đúng). */
export function recordAnswer(progress: Progress, wordId: string, correct: boolean, today: string): Progress {
  const next = addActivity(progress, today, correct ? XP.correctAnswer : 0);
  return {
    ...next,
    words: { ...next.words, [wordId]: reviewCard(progress.words[wordId], correct, today) },
  };
}

export function completeLesson(progress: Progress, lessonId: string, today: string): Progress {
  if (progress.lessonsDone.includes(lessonId)) return progress;
  const next = addActivity(progress, today, XP.lessonComplete, 0);
  return { ...next, lessonsDone: [...progress.lessonsDone, lessonId] };
}

/** Lưu điểm bài tập ngữ pháp (giữ điểm cao nhất). Thưởng XP khi đạt điểm tuyệt đối lần đầu. */
export function recordGrammarScore(
  progress: Progress,
  slug: string,
  score: number,
  total: number,
  today: string,
): Progress {
  const previous = progress.grammar[slug];
  const firstPerfect = score === total && (!previous || previous.best < previous.total);
  const next = addActivity(progress, today, firstPerfect ? XP.grammarPerfect : 0, 1);
  const best = previous && previous.best > score ? previous.best : score;
  return { ...next, grammar: { ...next.grammar, [slug]: { best, total } } };
}

/** Cấp độ người học dựa trên XP (cấp n cần 50·(n-1)² XP). */
export function levelFromXp(xp: number): { level: number; current: number; needed: number } {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const floorXp = 50 * (level - 1) ** 2;
  const nextXp = 50 * level ** 2;
  return { level, current: xp - floorXp, needed: nextXp - floorXp };
}
