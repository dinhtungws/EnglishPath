import { addDays } from "./dates";
import type { SrsCard } from "../types/progress";

/**
 * Lặp lại ngắt quãng kiểu Leitner.
 * Hộp 1-5 với khoảng cách ôn tập tương ứng (ngày). Hộp 5 = đã thuộc lâu dài.
 */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;

/** Cập nhật thẻ sau một lần trả lời. */
export function reviewCard(card: SrsCard | undefined, correct: boolean, today: string): SrsCard {
  const previous: SrsCard = card ?? { box: 0, due: today, seen: 0, correct: 0 };
  const seen = previous.seen + 1;

  if (!correct) {
    // Sai: quay về hộp 1 và ôn lại ngay hôm nay
    return { box: 1, due: today, seen, correct: previous.correct };
  }

  const box = Math.min(MAX_BOX, previous.box + 1);
  return {
    box,
    due: addDays(today, BOX_INTERVAL_DAYS[box]),
    seen,
    correct: previous.correct + 1,
  };
}

export function isDue(card: SrsCard, today: string): boolean {
  return card.box > 0 && card.due <= today;
}

export function isMastered(card: SrsCard): boolean {
  return card.box >= MAX_BOX;
}

/** Nhóm trạng thái hiển thị trên trang Ôn tập. */
export type SrsBucket = "due" | "new" | "learning" | "mastered";

export function bucketOf(card: SrsCard, today: string): SrsBucket {
  if (isMastered(card)) return "mastered";
  if (isDue(card, today)) return "due";
  if (card.box <= 1) return "new";
  return "learning";
}
