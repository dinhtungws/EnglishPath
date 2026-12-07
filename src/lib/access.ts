import { FREE_LESSONS_PER_LEVEL } from "./constants";
import type { VocabLesson } from "../types/content";

/**
 * Quy tắc truy cập bài học:
 * - Khách: chỉ {FREE_LESSONS_PER_LEVEL} bài đầu tiên của mỗi cấp độ.
 * - Người dùng đã đăng nhập (kể cả admin): tất cả bài.
 */
export function isLessonFree(lesson: VocabLesson, allLessons: readonly VocabLesson[]): boolean {
  const sameLevel = allLessons.filter((l) => l.level === lesson.level);
  const position = sameLevel.findIndex((l) => l.id === lesson.id);
  return position >= 0 && position < FREE_LESSONS_PER_LEVEL;
}

export function canAccessLesson(
  lesson: VocabLesson,
  allLessons: readonly VocabLesson[],
  isSignedIn: boolean,
): boolean {
  return isSignedIn || isLessonFree(lesson, allLessons);
}
