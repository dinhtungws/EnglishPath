"use client";

import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { getLevelInfo } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { VocabLesson, VocabWord } from "@/types/content";
import { ClozeMode } from "./ClozeMode";
import { FlashcardMode } from "./FlashcardMode";
import { ListenBuildMode } from "./ListenBuildMode";
import { QuizMode } from "./QuizMode";
import { TypingMode } from "./TypingMode";
import { WordListView } from "./WordListView";

type Mode = "list" | "flashcard" | "quiz" | "typing" | "cloze" | "listen";

const MODES: Array<{ id: Mode; label: string; icon: string }> = [
  { id: "list", label: "Từ vựng", icon: "📋" },
  { id: "flashcard", label: "Flashcard", icon: "🃏" },
  { id: "quiz", label: "Trắc nghiệm", icon: "✅" },
  { id: "typing", label: "Gõ từ", icon: "⌨️" },
  { id: "cloze", label: "Điền từ", icon: "📖" },
  { id: "listen", label: "Nghe ghép câu", icon: "🎧" },
];

interface LessonWorkspaceProps {
  lesson: VocabLesson;
  distractorPool: VocabWord[];
  nextLesson: { id: string; title: string } | null;
}

export function LessonWorkspace({ lesson, distractorPool, nextLesson }: LessonWorkspaceProps) {
  const [mode, setMode] = useState<Mode>("flashcard");
  const { progress } = useProgress();
  const levelInfo = getLevelInfo(lesson.level);
  const completed = progress.lessonsDone.includes(lesson.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link href={`/courses/${lesson.level.toLowerCase()}`} className="font-semibold hover:underline">
              ← Khoá {lesson.level}
            </Link>
            <Badge className={levelInfo.badgeClass}>{lesson.level}</Badge>
            <span className="text-muted">{lesson.words.length} từ vựng</span>
            {completed ? <Badge className="bg-emerald-300">✓ Đã hoàn thành</Badge> : null}
          </div>
          <h1 className="mt-2 text-3xl font-bold">
            {lesson.icon} {lesson.title}
          </h1>
          <p className="text-sm text-muted">{lesson.titleEn}</p>
        </div>

        {nextLesson ? (
          <Link href={`/lessons/${nextLesson.id}`} className="neo-btn bg-card px-4 py-2 text-sm">
            Bài tiếp: {nextLesson.title} →
          </Link>
        ) : null}
      </div>

      {/* Mode tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chế độ học">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              "neo-btn px-3.5 py-2 text-sm",
              mode === m.id ? "bg-ink text-card" : "bg-card text-ink hover:bg-paper",
            )}
          >
            <span>{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Mode body */}
      <div key={mode} className="motion-panel-in">
        {mode === "list" && <WordListView words={lesson.words} />}
        {mode === "flashcard" && <FlashcardMode words={lesson.words} />}
        {mode === "quiz" && <QuizMode lessonId={lesson.id} words={lesson.words} pool={distractorPool} />}
        {mode === "typing" && <TypingMode words={lesson.words} />}
        {mode === "cloze" && <ClozeMode words={lesson.words} />}
        {mode === "listen" && <ListenBuildMode words={lesson.words} />}
      </div>
    </div>
  );
}
