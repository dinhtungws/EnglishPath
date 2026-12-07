/** Kiểu dữ liệu nội dung học (khớp với JSON sinh ra từ scripts/build_data.py). */

export type CefrLevel = "A1" | "A2" | "B1" | "B2";

export interface VocabWord {
  id: string;
  word: string;
  pos: string;
  /** IPA giọng Mỹ lấy từ CMU Pronouncing Dictionary. */
  ipa: string | null;
  /** Cấp độ CEFR-J của từ. */
  cefr: CefrLevel | null;
  /** Nghĩa tiếng Việt do biên soạn. */
  vi: string;
  /** Định nghĩa tiếng Anh từ WordNet. */
  definition: string | null;
  example: string;
  exampleVi: string;
}

export interface VocabLesson {
  id: string;
  level: CefrLevel;
  title: string;
  titleEn: string;
  icon: string;
  words: VocabWord[];
}

/** Một mục trong từ điển tổng hợp (CEFR-J + CMUdict + WordNet). */
export interface DictionaryEntry {
  w: string;
  pos: string;
  level: CefrLevel;
  ipa: string | null;
  def: string | null;
}

/** Mục từ điển đã gắn nghĩa tiếng Việt (nếu có). */
export interface DictionaryResult extends DictionaryEntry {
  vi: string | null;
}

export interface GrammarExample {
  en: string;
  vi: string;
}

export interface GrammarTable {
  headers: string[];
  rows: string[][];
}

export interface GrammarSection {
  heading: string;
  body: string;
  examples?: GrammarExample[];
  table?: GrammarTable;
}

export interface GrammarExercise {
  id: string;
  type: "choice";
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface GrammarTopic {
  slug: string;
  level: CefrLevel;
  order: number;
  title: string;
  titleEn: string;
  summary: string;
  sections: GrammarSection[];
  tips: string[];
  exercises: GrammarExercise[];
}

export interface SoundExample {
  word: string;
  ipa: string | null;
}

export interface PhoneticSound {
  symbol: string;
  type: "vowel" | "diphthong" | "consonant";
  group: string;
  voiced: boolean | null;
  tipVi: string;
  examples: SoundExample[];
}

export interface DataSource {
  name: string;
  owner: string;
  url: string;
}

export interface DataMeta {
  generatedAt: string;
  dictionary: { total: number; with_ipa: number; with_definition: number };
  lessons: number;
  lessonWords: number;
  grammarTopics: number;
  grammarExercises: number;
  sounds: number;
  sources: DataSource[];
}
