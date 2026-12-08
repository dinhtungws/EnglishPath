"use client";

import { useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/utils";
import type { GrammarExercise } from "@/types/content";

interface GrammarExerciseRunnerProps {
  slug: string;
  exercises: GrammarExercise[];
}

export function GrammarExerciseRunner({ slug, exercises }: GrammarExerciseRunnerProps) {
  const { progress, saveGrammar } = useProgress();
  const previous = progress.grammar[slug];

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = exercises[index];

  function pick(optionIdx: number) {
    if (selected !== null || !current) return;
    setSelected(optionIdx);
    if (optionIdx === current.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= exercises.length) {
      saveGrammar(slug, score, exercises.length);
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }

  function restart() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setDone(false);
  }

  if (done) {
    const perfect = score === exercises.length;
    return (
      <Card className="motion-panel-in space-y-4 text-center">
        <p className="motion-celebrate text-4xl">{perfect ? "🌟" : "📝"}</p>
        <h3 className="text-2xl font-bold">
          Bạn đạt {score} / {exercises.length} câu
        </h3>
        <p className="text-sm text-muted">
          {perfect
            ? "Điểm tuyệt đối! Bạn đã nắm vững điểm ngữ pháp này (+15 XP lần đầu)."
            : "Đọc lại giải thích ở các câu sai và thử làm lại để đạt điểm tối đa nhé."}
        </p>
        <Button variant="primary" onClick={restart}>
          Làm lại bài tập
        </Button>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-bold">
          Bài tập {index + 1} / {exercises.length}
        </span>
        {previous ? (
          <span className="text-xs text-muted">
            Điểm cao nhất: {previous.best}/{previous.total}
          </span>
        ) : null}
      </div>

      <ProgressBar value={index} max={exercises.length} />

      <div key={index} className="motion-panel-in space-y-4">
        <p className="text-lg font-bold">{current.question}</p>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {current.options.map((option, optIdx) => {
            const isRight = optIdx === current.answer;
            let style = "bg-card hover:bg-paper";
            if (selected !== null) {
              if (isRight) style = "motion-correct bg-emerald-200 text-zinc-950 !opacity-100";
              else if (optIdx === selected) style = "motion-wrong bg-rose-200 text-zinc-950 !opacity-100";
              else style = "opacity-50";
            }

            return (
              <button
                key={option}
                type="button"
                disabled={selected !== null}
                onClick={() => pick(optIdx)}
                className={cn("neo-btn justify-start px-4 py-3 text-left text-sm", style)}
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-paper text-xs font-bold text-ink">
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {selected !== null ? (
          <div className="motion-feedback-bar space-y-3 rounded-xl border-2 border-ink bg-paper p-4">
            <p className={cn("text-sm font-bold", selected === current.answer ? "text-good" : "text-bad")}>
              {selected === current.answer ? "✓ Chính xác!" : "✗ Chưa chính xác."}
            </p>
            <p className="text-sm text-ink">{current.explanation}</p>
            <div className="flex justify-end">
              <Button variant="primary" onClick={next}>
                {index + 1 >= exercises.length ? "Hoàn thành" : "Câu tiếp →"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
