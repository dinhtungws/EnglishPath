import dictionaryJson from "./generated/dictionary.json";
import grammarJson from "./generated/grammar.json";
import lessonsJson from "./generated/lessons.json";
import metaJson from "./generated/meta.json";
import soundsJson from "./generated/sounds.json";
import type {
  CefrLevel,
  DataMeta,
  DictionaryEntry,
  GrammarTopic,
  PhoneticSound,
  VocabLesson,
  VocabWord,
} from "@/types/content";

/**
 * Điểm truy cập duy nhất tới dữ liệu học (sinh bởi `npm run data:build`).
 * Chỉ import file này ở phía server (page/route). Component client nhận dữ liệu qua props.
 */

export const lessons = lessonsJson as unknown as VocabLesson[];
export const grammarTopics = grammarJson as unknown as GrammarTopic[];
export const sounds = soundsJson as unknown as PhoneticSound[];
export const dictionary = dictionaryJson as unknown as DictionaryEntry[];
export const dataMeta = metaJson as unknown as DataMeta;

export function getLesson(id: string): VocabLesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

export function getLessonsByLevel(level: CefrLevel): VocabLesson[] {
  return lessons.filter((lesson) => lesson.level === level);
}

export function getGrammarTopic(slug: string): GrammarTopic | undefined {
  return grammarTopics.find((topic) => topic.slug === slug);
}

export function getGrammarByLevel(level: CefrLevel): GrammarTopic[] {
  return grammarTopics.filter((topic) => topic.level === level);
}

/** Toàn bộ từ trong các bài học (dùng làm kho đáp án nhiễu & ôn tập). */
export const allLessonWords: VocabWord[] = lessons.flatMap((lesson) => lesson.words);

export function findWordById(id: string): VocabWord | undefined {
  return allLessonWords.find((word) => word.id === id);
}

/** Bài kế tiếp trong cùng lộ trình (A1 → B2). */
export function getNextLesson(id: string): VocabLesson | undefined {
  const index = lessons.findIndex((lesson) => lesson.id === id);
  return index >= 0 ? lessons[index + 1] : undefined;
}
