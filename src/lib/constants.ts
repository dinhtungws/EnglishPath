import type { CefrLevel } from "@/types/content";

export const SITE_NAME = "EnglishPath";
export const SITE_TAGLINE = "Học tiếng Anh chuẩn CEFR từ A1 đến B2";

export interface LevelInfo {
  id: CefrLevel;
  name: string;
  /** Mô tả ngắn bằng tiếng Việt. */
  description: string;
  /** Nhãn mục tiêu năng lực chuẩn CEFR. */
  cefrTag: string;
  /** Kỹ năng trọng tâm ở cấp độ. */
  skills: string[];
  /** Lớp CSS màu cho huy hiệu cấp độ. */
  badgeClass: string;
}

export const LEVELS: LevelInfo[] = [
  {
    id: "A1",
    name: "Sơ cấp",
    description: "Giao tiếp rất cơ bản: chào hỏi, giới thiệu bản thân, lớp học và đồ vật quen thuộc.",
    cefrTag: "CEFR A1 · Khởi đầu",
    skills: ["Chào hỏi, giới thiệu", "Câu đơn giản với to be & hiện tại đơn", "Từ vựng đời sống cơ bản"],
    badgeClass: "bg-emerald-300",
  },
  {
    id: "A2",
    name: "Cơ bản",
    description: "Nói về sinh hoạt hằng ngày, mua sắm, du lịch, sức khoẻ, thể thao và giao tiếp tự tin hơn.",
    cefrTag: "CEFR A2 · Giao tiếp cơ bản",
    skills: ["Quá khứ đơn, tiếp diễn & tương lai", "So sánh & động từ khuyết thiếu", "Hội thoại thường ngày"],
    badgeClass: "bg-sky-300",
  },
  {
    id: "B1",
    name: "Trung cấp",
    description: "Diễn đạt ý kiến, kể trải nghiệm, phân tích tình huống và hiểu ý chính văn bản quen thuộc.",
    cefrTag: "CEFR B1 · Độc lập",
    skills: ["Hiện tại hoàn thành & tiếp diễn", "Câu điều kiện, V-ing / to V", "Viết đoạn văn mạch lạc"],
    badgeClass: "bg-amber-300",
  },
  {
    id: "B2",
    name: "Trung - cao cấp",
    description: "Hiểu văn bản phức tạp, tranh luận học thuật, viết luận chặt chẽ và giao tiếp tự tin ở chuẩn B2.",
    cefrTag: "CEFR B2 · Thành thạo",
    skills: ["Bị động, mệnh đề quan hệ, đảo ngữ", "Điều kiện hỗn hợp, câu chẻ & giả định", "Lập luận & viết luận học thuật"],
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
