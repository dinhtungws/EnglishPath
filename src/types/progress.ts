/** Kiểu dữ liệu tiến độ học của người dùng. */

export interface SrsCard {
  /** Hộp Leitner 0-5 (0 = chưa học). */
  box: number;
  /** Ngày cần ôn lại, định dạng YYYY-MM-DD. */
  due: string;
  /** Số lần đã gặp. */
  seen: number;
  /** Số lần trả lời đúng. */
  correct: number;
}

export interface StreakState {
  current: number;
  best: number;
  /** Ngày học gần nhất YYYY-MM-DD ("" nếu chưa học). */
  lastDay: string;
}

export interface GrammarScore {
  best: number;
  total: number;
}

export interface Progress {
  version: 1;
  xp: number;
  streak: StreakState;
  /** Số hoạt động học theo ngày (dùng cho heatmap). */
  activity: Record<string, number>;
  /** Thẻ SRS theo id từ (ví dụ "a1-01-03"). */
  words: Record<string, SrsCard>;
  /** Danh sách id bài từ vựng đã hoàn thành. */
  lessonsDone: string[];
  /** Điểm bài tập ngữ pháp theo slug. */
  grammar: Record<string, GrammarScore>;
  updatedAt: string;
}

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  xp: 0,
  streak: { current: 0, best: 0, lastDay: "" },
  activity: {},
  words: {},
  lessonsDone: [],
  grammar: {},
  updatedAt: "1970-01-01T00:00:00.000Z",
};

export function createEmptyProgress(): Progress {
  return {
    ...EMPTY_PROGRESS,
    streak: { ...EMPTY_PROGRESS.streak },
    activity: {},
    words: {},
    lessonsDone: [],
    grammar: {},
    updatedAt: new Date().toISOString(),
  };
}
