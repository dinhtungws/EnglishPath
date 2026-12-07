import type { CefrLevel } from "@/types/content";

export const SITE_NAME = "EnglishPath";
export const SITE_TAGLINE = "Học tiếng Anh từ con số 0 đến IELTS 6.5";

export interface LevelInfo {
  id: CefrLevel;
  name: string;
  /** Mô tả ngắn bằng tiếng Việt. */
  description: string;
  /** Mức IELTS tham khảo tương ứng. */
  ielts: string;
  /** Số từ vựng ước tính cần nắm ở cấp độ (CEFR-J). */
  skills: string[];
  /** Lớp CSS màu cho huy hiệu cấp độ. */
  badgeClass: string;
}

export const LEVELS: LevelInfo[] = [
  {
    id: "A1",
    name: "Sơ cấp",
    description: "Giao tiếp rất cơ bản: chào hỏi, giới thiệu bản thân, nói về đồ vật quen thuộc.",
    ielts: "Dưới 3.0",
    skills: ["Chào hỏi, giới thiệu", "Câu đơn giản với to be", "Số đếm, thời gian, đồ ăn"],
    badgeClass: "bg-emerald-300",
  },
  {
    id: "A2",
    name: "Cơ bản",
    description: "Nói về sinh hoạt hằng ngày, mua sắm, du lịch, sức khoẻ bằng câu ngắn.",
    ielts: "Khoảng 3.0 – 4.0",
    skills: ["Quá khứ & tương lai đơn giản", "So sánh", "Hội thoại thường ngày"],
    badgeClass: "bg-sky-300",
  },
  {
    id: "B1",
    name: "Trung cấp",
    description: "Diễn đạt ý kiến, kể trải nghiệm, hiểu ý chính của văn bản quen thuộc.",
    ielts: "Khoảng 4.0 – 5.0",
    skills: ["Hiện tại hoàn thành", "Câu điều kiện", "Viết đoạn văn ngắn"],
    badgeClass: "bg-amber-300",
  },
  {
    id: "B2",
    name: "Trung - cao cấp",
    description: "Hiểu văn bản phức tạp, tranh luận, viết bài luận. Đây là mục tiêu IELTS 6.5.",
    ielts: "Khoảng 5.5 – 6.5",
    skills: ["Câu bị động, mệnh đề quan hệ", "Từ nối học thuật", "Viết Task 1 & Task 2"],
    badgeClass: "bg-rose-300",
  },
];

export const LEVEL_IDS: CefrLevel[] = LEVELS.map((l) => l.id);

export function getLevelInfo(level: CefrLevel): LevelInfo {
  const info = LEVELS.find((l) => l.id === level);
  if (!info) throw new Error(`Cấp độ không tồn tại: ${level}`);
  return info;
}

/** Khách chưa đăng nhập được học miễn phí N bài đầu của mỗi cấp độ. */
export const FREE_LESSONS_PER_LEVEL = 1;

/** Điểm kinh nghiệm. */
export const XP = {
  correctAnswer: 1,
  lessonComplete: 10,
  grammarPerfect: 15,
} as const;

/** Tỉ lệ đúng tối thiểu để tính là hoàn thành bài. */
export const PASS_RATIO = 0.8;

/** Số câu trong một lượt trắc nghiệm / ôn tập. */
export const QUIZ_LENGTH = 10;
export const REVIEW_SESSION_SIZE = 15;
