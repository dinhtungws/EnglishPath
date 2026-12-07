import { allLessonWords, dictionary } from "./index";
import type { CefrLevel, DictionaryResult } from "@/types/content";

/** Nghĩa tiếng Việt có sẵn từ các bài học đã biên soạn (theo từ). */
const viFromLessons = new Map<string, string>();
for (const word of allLessonWords) {
  if (!viFromLessons.has(word.word)) viFromLessons.set(word.word, word.vi);
}

export interface DictionaryQuery {
  q?: string;
  level?: CefrLevel | "";
  pos?: string;
  limit?: number;
  offset?: number;
  /** Nghĩa tiếng Việt do admin chỉnh, khoá "từ|loại từ". */
  overrides?: Record<string, string>;
}

export interface DictionaryPage {
  total: number;
  results: DictionaryResult[];
}

export function overrideKey(word: string, pos: string): string {
  return `${word.toLowerCase()}|${pos}`;
}

export function viFor(word: string, pos: string, overrides: Record<string, string> = {}): string | null {
  return overrides[overrideKey(word, pos)] ?? viFromLessons.get(word) ?? null;
}

/** Điểm khớp: càng nhỏ càng ưu tiên (0 = trùng hoàn toàn). */
function rank(word: string, vi: string | null, needle: string): number {
  if (word === needle) return 0;
  if (word.startsWith(needle)) return 1;
  if (word.includes(needle)) return 2;
  if (vi && vi.toLowerCase().includes(needle)) return 3;
  return -1;
}

export function searchDictionary(query: DictionaryQuery): DictionaryPage {
  const needle = (query.q ?? "").trim().toLowerCase();
  const limit = Math.min(Math.max(query.limit ?? 30, 1), 100);
  const offset = Math.max(query.offset ?? 0, 0);
  const overrides = query.overrides ?? {};

  const matched: Array<{ score: number; entry: DictionaryResult }> = [];
  for (const entry of dictionary) {
    if (query.level && entry.level !== query.level) continue;
    if (query.pos && entry.pos !== query.pos) continue;
    const vi = viFor(entry.w, entry.pos, overrides);
    let score = 0;
    if (needle) {
      score = rank(entry.w, vi, needle);
      if (score < 0) continue;
    }
    matched.push({ score, entry: { ...entry, vi } });
  }

  // Sắp xếp theo độ khớp rồi theo bảng chữ cái (dictionary đã sắp theo từ)
  if (needle) matched.sort((a, b) => a.score - b.score || a.entry.w.localeCompare(b.entry.w));

  return {
    total: matched.length,
    results: matched.slice(offset, offset + limit).map((item) => item.entry),
  };
}

export function listPartsOfSpeech(): string[] {
  return [...new Set(dictionary.map((entry) => entry.pos))].sort();
}
