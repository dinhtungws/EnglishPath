"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { FREE_LESSONS_PER_LEVEL } from "@/lib/constants";

export interface LessonSummary {
  id: string;
  title: string;
  titleEn: string;
  icon: string;
  wordCount: number;
}

interface CourseLessonsGridProps {
  lessons: LessonSummary[];
  isSignedIn: boolean;
}

export function CourseLessonsGrid({ lessons, isSignedIn }: CourseLessonsGridProps) {
  const { progress } = useProgress();
  const doneCount = lessons.filter((l) => progress.lessonsDone.includes(l.id)).length;

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <div className="flex items-center justify-between text-sm font-bold">
          <span>Tiến độ từ vựng cấp độ này</span>
          <span>
            {doneCount} / {lessons.length} bài hoàn thành
          </span>
        </div>
        <ProgressBar value={doneCount} max={lessons.length} />
      </Card>

      <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson, idx) => {
          const done = progress.lessonsDone.includes(lesson.id);
          const locked = !isSignedIn && idx >= FREE_LESSONS_PER_LEVEL;

          return (
            <Link key={lesson.id} href={`/lessons/${lesson.id}`}>
              <Card interactive className="flex h-full flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="icon-hop text-2xl">{lesson.icon}</span>
                    {done ? (
                      <Badge className="bg-emerald-300">✓ Đã xong</Badge>
                    ) : locked ? (
                      <Badge className="bg-paper">🔒 Đăng nhập</Badge>
                    ) : (
                      <Badge className="bg-accent/80">Miễn phí</Badge>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold">
                    Bài {idx + 1}: {lesson.title}
                  </h3>
                  <p className="text-xs text-muted">{lesson.titleEn}</p>
                </div>

                <div className="flex items-center justify-between border-t-2 border-ink/10 pt-2 text-xs font-semibold text-muted">
                  <span>{lesson.wordCount} từ · 6 chế độ</span>
                  <span className="text-ink">
                    {locked ? "Mở khoá" : "Vào học"} <span className="arrow-nudge">→</span>
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
