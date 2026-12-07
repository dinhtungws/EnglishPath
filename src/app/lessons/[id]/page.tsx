import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthGateCard } from "@/components/layout/AuthGateCard";
import { LessonWorkspace } from "@/components/lesson/LessonWorkspace";
import { allLessonWords, getLesson, getNextLesson, lessons } from "@/data";
import { canAccessLesson } from "@/lib/access";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const lesson = getLesson(params.id);
  if (!lesson) return { title: "Không tìm thấy bài học" };
  return { title: `${lesson.level} · ${lesson.title}` };
}

export default async function LessonPage({ params }: { params: { id: string } }) {
  const lesson = getLesson(params.id);
  if (!lesson) notFound();

  const user = await getCurrentUser();
  if (!canAccessLesson(lesson, lessons, Boolean(user))) {
    return (
      <AuthGateCard
        title={`Đăng nhập để học "${lesson.title}"`}
        description="Bài 1 của mỗi cấp độ A1–B2 hoàn toàn miễn phí cho khách. Đăng nhập bằng tài khoản Gmail (miễn phí) để mở khoá toàn bộ 28 bài học và lưu tiến độ SRS."
        callbackUrl={`/lessons/${lesson.id}`}
      />
    );
  }

  // Gửi kho từ cùng cấp (hoặc toàn bộ nếu ít) để làm đáp án nhiễu cho trắc nghiệm
  const sameLevelWords = lessons
    .filter((l) => l.level === lesson.level)
    .flatMap((l) => l.words);
  const distractorPool = sameLevelWords.length >= 20 ? sameLevelWords : allLessonWords;
  const next = getNextLesson(lesson.id);

  return (
    <LessonWorkspace
      lesson={lesson}
      distractorPool={distractorPool}
      nextLesson={next ? { id: next.id, title: next.title } : null}
    />
  );
}
