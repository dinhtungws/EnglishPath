"use client";

import { useCallback, useEffect, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LessonMinigame } from "./LessonMinigame";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { PASS_RATIO } from "@/lib/constants";
import { generateQuiz, type QuizQuestion } from "@/lib/quiz";
import { speakEnglish } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface QuizModeProps {
  lessonId: string;
  words: VocabWord[];
  pool: VocabWord[];
}

export function QuizMode({ lessonId, words, pool }: QuizModeProps) {
  const { recordWord, markLessonComplete } = useProgress();
  const { accent } = useThemePrefs();

  const [questions, setQuestions] = useState<QuizQuestion[]>(() => generateQuiz(words, pool, words.length));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = questions[index];

  useEffect(() => {
    if (current?.kind === "listen" && !done) {
      speakEnglish(current.prompt, { accent });
    }
  }, [current, done, accent]);

  const choose = useCallback(
    (optionIndex: number) => {
      if (selected !== null || !current) return;
      const isRight = optionIndex === current.answerIndex;
      setSelected(optionIndex);
      if (isRight) setScore((s) => s + 1);
      recordWord(current.wordId, isRight);
    },
    [selected, current, recordWord],
  );

  const next = useCallback(() => {
    if (index + 1 >= questions.length) {
      const ratio = questions.length > 0 ? score / questions.length : 0;
      if (ratio >= PASS_RATIO) markLessonComplete(lessonId);
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }, [index, questions.length, score, lessonId, markLessonComplete]);

  // Phím tắt 1-4 chọn đáp án, Enter sang câu tiếp
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (done) return;
      if (selected === null && ["1", "2", "3", "4"].includes(e.key)) {
        choose(Number(e.key) - 1);
      } else if (selected !== null && e.key === "Enter") {
        next();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [done, selected, choose, next]);

  // AUTO_ADVANCE_3S: tự động chuyển câu tiếp theo sau 3 giây khi đã chốt đáp án
  useEffect(() => {
    if (!(selected !== null)) return;
    const t = setTimeout(() => {
      next();
    }, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, index]);

  function restart() {
    setQuestions(generateQuiz(words, pool, words.length));
    setIndex(0);
    setSelected(null);
    setScore(0);
    setDone(false);
  }

  if (questions.length === 0) {
    return <Card>Không đủ từ để tạo bài trắc nghiệm.</Card>;
  }

  if (done) {
    const passed = score / questions.length >= PASS_RATIO;
    return (
      <Card className="motion-panel-in mx-auto max-w-xl text-center">
        <p className="motion-celebrate text-4xl">{passed ? "🏆" : "💪"}</p>
        <h2 className="mt-3 text-2xl font-bold">
          Kết quả: {score} / {questions.length} câu đúng
        </h2>
        <p className="mt-2 text-sm text-muted">
          {passed
            ? "Xuất sắc! Bài học này đã được đánh dấu hoàn thành (+10 XP)."
            : `Đạt tối thiểu ${Math.round(PASS_RATIO * 100)}% để hoàn thành bài học. Hãy thử lại nhé!`}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="primary" onClick={restart}>
            Làm lượt mới
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          Câu {index + 1} / {questions.length}
        </span>
        <span key={score} className="motion-pop inline-block text-good">
          Đúng: {score}
        </span>
      </div>
      <ProgressBar value={index} max={questions.length} />

      <LessonMinigame
        mode="quiz"
        score={score}
        total={questions.length}
        outcome={selected === null ? null : selected === current.answerIndex ? "correct" : "wrong"}
        stepKey={index}
      />

      <Card key={index} className="motion-panel-in space-y-5">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">
            {current.kind === "en-vi" && "Chọn nghĩa tiếng Việt đúng"}
            {current.kind === "vi-en" && "Chọn từ tiếng Anh tương ứng"}
            {current.kind === "listen" && "Nghe và chọn từ đúng"}
          </p>

          {current.kind === "listen" ? (
            <div className="mt-4 flex justify-center">
              <SpeakButton text={current.prompt} label="Nghe lại từ" className="px-5 py-3 text-base" />
            </div>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl font-bold">{current.prompt}</p>
              {current.hint ? <p className="mt-1 font-mono text-sm text-muted">/{current.hint}/</p> : null}
              {current.kind === "en-vi" ? (
                <div className="mt-3 flex justify-center">
                  <SpeakButton text={current.prompt} label="Nghe" />
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {current.options.map((option, optIdx) => {
            const isCorrect = optIdx === current.answerIndex;
            const isPicked = optIdx === selected;
            let stateClass = "bg-card hover:bg-paper";
            if (selected !== null) {
              if (isCorrect) stateClass = "motion-correct bg-emerald-200 text-zinc-950 !opacity-100";
              else if (isPicked) stateClass = "motion-wrong bg-rose-200 text-zinc-950 !opacity-100";
              else stateClass = "bg-card opacity-50";
            }

            return (
              <button
                key={option}
                type="button"
                disabled={selected !== null}
                onClick={() => choose(optIdx)}
                className={cn(
                  "neo-btn justify-start px-4 py-3 text-left text-sm",
                  stateClass,
                )}
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-paper text-xs font-bold text-ink">
                  {optIdx + 1}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {selected !== null ? (
          <div className="motion-feedback-bar flex items-center justify-between border-t-2 border-ink/15 pt-4">
            <p className={cn("text-sm font-bold", selected === current.answerIndex ? "text-good" : "text-bad")}>
              {selected === current.answerIndex
                ? "✓ Chính xác! +1 XP"
                : `✗ Chưa đúng. Đáp án: ${current.options[current.answerIndex]}`}
            </p>
            <Button variant="primary" onClick={next}>
              {index + 1 >= questions.length ? "Xem kết quả" : "Câu tiếp →"}
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
