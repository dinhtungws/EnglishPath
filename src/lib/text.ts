/** Xử lý chuỗi cho các bài tập (chuẩn hoá đáp án, tạo câu điền khuyết). */

/** Chuẩn hoá để so sánh đáp án người dùng gõ: bỏ hoa/thường, dấu câu thừa, khoảng trắng. */
export function normalizeAnswer(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSameAnswer(input: string, expected: string): boolean {
  return normalizeAnswer(input) === normalizeAnswer(expected);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface Cloze {
  /** Câu đã che từ, ví dụ "I like to ____ books." */
  text: string;
  /** Dạng của từ xuất hiện trong câu gốc (có thể đã chia). */
  answer: string;
}

/**
 * Che từ cần học trong câu ví dụ. Hỗ trợ dạng chia đơn giản (study -> studies, close -> closes...).
 * Trả về null nếu không tìm thấy từ trong câu.
 */
export function makeCloze(sentence: string, word: string): Cloze | null {
  const base = escapeRegExp(word);
  const stem = word.length > 3 ? escapeRegExp(word.slice(0, -1)) : base;
  const pattern = new RegExp(`\\b(${base}\\w*|${stem}(?:ies|ied|ing|ed|es|s)?)\\b`, "i");
  const match = sentence.match(pattern);
  if (!match || match.index === undefined) return null;
  const blank = "_".repeat(Math.max(4, match[0].length));
  return {
    text: sentence.slice(0, match.index) + blank + sentence.slice(match.index + match[0].length),
    answer: match[0],
  };
}

/** Tách câu thành các từ (giữ nguyên dấu câu dính vào từ) để làm bài ghép câu. */
export function splitWords(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter(Boolean);
}

/** Gợi ý: hiển thị n chữ cái đầu, còn lại là dấu gạch. */
export function hintMask(word: string, revealed: number): string {
  return word
    .split("")
    .map((char, index) => (char === " " ? " " : index < revealed ? char : "_"))
    .join(" ");
}
