import { shuffle } from "./shuffle";
import type { VocabWord } from "../types/content";

export type QuestionKind = "en-vi" | "vi-en" | "listen";

export interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  wordId: string;
  /** Nội dung hiển thị (hoặc từ cần đọc nếu kind = "listen"). */
  prompt: string;
  /** Phụ đề (ví dụ IPA). */
  hint: string | null;
  options: string[];
  answerIndex: number;
}

const KINDS: QuestionKind[] = ["en-vi", "vi-en", "listen"];

/** Chọn 3 đáp án nhiễu: ưu tiên cùng từ loại, tránh trùng đáp án đúng. */
function pickDistractors(target: VocabWord, pool: readonly VocabWord[], read: (w: VocabWord) => string, random: () => number): string[] {
  const correct = read(target);
  const unique = new Map<string, VocabWord>();
  for (const candidate of pool) {
    const text = read(candidate);
    if (candidate.id !== target.id && text !== correct && !unique.has(text)) {
      unique.set(text, candidate);
    }
  }
  const candidates = [...unique.values()];
  const samePos = shuffle(candidates.filter((c) => c.pos === target.pos), random);
  const others = shuffle(candidates.filter((c) => c.pos !== target.pos), random);
  return [...samePos, ...others].slice(0, 3).map(read);
}

/**
 * Tạo bộ câu hỏi trắc nghiệm.
 * @param words các từ cần kiểm tra
 * @param pool  kho từ dùng để lấy đáp án nhiễu (nên rộng hơn `words`)
 */
export function generateQuiz(
  words: readonly VocabWord[],
  pool: readonly VocabWord[],
  count: number,
  kinds: readonly QuestionKind[] = KINDS,
  random: () => number = Math.random,
): QuizQuestion[] {
  const chosen = shuffle(words, random).slice(0, count);
  const questions: QuizQuestion[] = [];

  chosen.forEach((word, index) => {
    const kind = kinds[index % kinds.length];
    const reader = kind === "en-vi" ? (w: VocabWord) => w.vi : (w: VocabWord) => w.word;
    const distractors = pickDistractors(word, pool, reader, random);
    // Cần đủ 4 lựa chọn; nếu kho từ quá nhỏ thì bỏ câu hỏi này
    if (distractors.length < 3) return;

    const options = shuffle([reader(word), ...distractors], random);
    questions.push({
      id: `${word.id}:${kind}`,
      kind,
      wordId: word.id,
      prompt: kind === "vi-en" ? word.vi : word.word,
      hint: kind === "en-vi" ? word.ipa : null,
      options,
      answerIndex: options.indexOf(reader(word)),
    });
  });

  return questions;
}
