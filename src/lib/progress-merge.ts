import { createEmptyProgress, type Progress, type SrsCard } from "../types/progress";

/**
 * Gộp hai bản tiến độ (ví dụ tiến độ khách trên máy + tiến độ đã lưu trên tài khoản)
 * để không mất dữ liệu khi người dùng đăng nhập lần đầu.
 */

function betterCard(a: SrsCard | undefined, b: SrsCard | undefined): SrsCard | undefined {
  if (!a) return b;
  if (!b) return a;
  // Ưu tiên thẻ đã gặp nhiều lần hơn; nếu bằng nhau lấy thẻ ở hộp cao hơn
  if (a.seen !== b.seen) return a.seen > b.seen ? a : b;
  return a.box >= b.box ? a : b;
}

export function mergeProgress(a: Progress, b: Progress): Progress {
  const merged = createEmptyProgress();

  merged.xp = Math.max(a.xp, b.xp);

  const latest = a.streak.lastDay >= b.streak.lastDay ? a.streak : b.streak;
  merged.streak = { current: latest.current, best: Math.max(a.streak.best, b.streak.best), lastDay: latest.lastDay };

  for (const day of new Set([...Object.keys(a.activity), ...Object.keys(b.activity)])) {
    merged.activity[day] = Math.max(a.activity[day] ?? 0, b.activity[day] ?? 0);
  }

  for (const id of new Set([...Object.keys(a.words), ...Object.keys(b.words)])) {
    const card = betterCard(a.words[id], b.words[id]);
    if (card) merged.words[id] = card;
  }

  merged.lessonsDone = [...new Set([...a.lessonsDone, ...b.lessonsDone])];

  for (const slug of new Set([...Object.keys(a.grammar), ...Object.keys(b.grammar)])) {
    const x = a.grammar[slug];
    const y = b.grammar[slug];
    merged.grammar[slug] = !x ? y : !y ? x : x.best >= y.best ? x : y;
  }

  merged.updatedAt = new Date().toISOString();
  return merged;
}

/** Tiến độ có dữ liệu thực sự (đã học gì đó) hay còn trống. */
export function hasProgress(progress: Progress): boolean {
  return progress.xp > 0 || progress.lessonsDone.length > 0 || Object.keys(progress.words).length > 0;
}
