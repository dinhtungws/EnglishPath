"use client";

import { useEffect, useMemo, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LessonMinigame } from "./LessonMinigame";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { shuffle } from "@/lib/shuffle";
import { makeCloze } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface ClozeModeProps {
  words: VocabWord[];
}

interface ClozeItem {
  word: VocabWord;
  clozeText: string;
  answer: string;
  options: string[];
}

function buildItems(words: VocabWord[]): ClozeItem[] {
  const items: ClozeItem[] = [];
  for (const word of shuffle(words)) {
    const cloze = makeCloze(word.example, word.word);
    if (!cloze) continue;
    const distractors = shuffle(words.filter((w) => w.id !== word.id))
      .slice(0, 3)
      .map((w) => w.word);
    if (distractors.length < 3) continue;
    items.push({
      word,
      clozeText: cloze.text,
      answer: cloze.answer,
      options: shuffle([cloze.answer, ...distractors]),
    });
  }
  return items;
}

export function ClozeMode({ words }: ClozeModeProps) {
  const { recordWord } = useProgress();
  const [seed, setSeed] = useState(0);
  const items = useMemo(() => {
    void seed;
    return buildItems(words);
  }, [words, seed]);

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = items[index];

  function selectOption(opt: string) {
    if (picked !== null || !current) return;
    const ok = opt.toLowerCase() === current.answer.toLowerCase();
    setPicked(opt);
    if (ok) setScore((s) => s + 1);
    recordWord(current.word.id, ok);
  }

  function next() {
    if (index + 1 >= items.length) setDone(true);
    else {
      setIndex((i) => i + 1);
      setPicked(null);
    }
  }

  // AUTO_ADVANCE_3S: tự động chuyển câu tiếp theo sau 3 giây khi đã chốt đáp án
  useEffect(() => {
    if (!(picked !== null)) return;
    const t = setTimeout(() => {
      next();
    }, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, index]);

  function restart() {
    setSeed((s) => s + 1);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  }

  if (items.length === 0) {
    return <Card>Bài học chưa đủ câu ví dụ cho chế độ điền từ.</Card>;
  }

  if (done) {
    return (
      <Card className="motion-panel-in mx-auto max-w-xl text-center">
        <p className="motion-celebrate text-4xl">📖</p>
        <h2 className="mt-3 text-2xl font-bold">Hoàn thành Đọc hiểu điền từ!</h2>
        <p className="mt-2 text-muted">
          Bạn điền đúng <strong className="text-ink">{score}/{items.length}</strong> câu.
        </p>
        <Button variant="primary" className="mt-6" onClick={restart}>
          Luyện lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          Câu {index + 1} / {items.length}
        </span>
        <span key={score} className="motion-pop inline-block text-good">
          Đúng: {score}
        </span>
      </div>
      <ProgressBar value={index} max={items.length} />

      <LessonMinigame
        mode="cloze"
        score={score}
        total={items.length}
        outcome={picked === null ? null : picked === current.answer ? "correct" : "wrong"}
        stepKey={index}
      />

      <Card key={index} className="motion-panel-in space-y-5">
        <div className="space-y-2 text-center">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Chọn từ điền vào chỗ trống</p>
          <p className="font-display text-2xl font-bold leading-relaxed">{current.clozeText}</p>
          <p className="text-sm text-muted">{current.word.exampleVi}</p>
          <div className="pt-1">
            <SpeakButton text={current.word.example} label="Nghe cả câu" />
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {current.options.map((option) => {
            const isRight = option.toLowerCase() === current.answer.toLowerCase();
            let style = "bg-card hover:bg-paper";
            if (picked !== null) {
              if (isRight) style = "motion-correct bg-emerald-200 text-zinc-950 !opacity-100";
              else if (picked === option) style = "motion-wrong bg-rose-200 text-zinc-950 !opacity-100";
              else style = "opacity-50";
            }
            return (
              <button
                key={option}
                type="button"
                disabled={picked !== null}
                onClick={() => selectOption(option)}
                className={cn("neo-btn py-3 text-base", style)}
              >
                {option}
              </button>
            );
          })}
        </div>

        {picked !== null ? (
          <div className="motion-feedback-bar flex items-center justify-between border-t-2 border-ink/15 pt-4">
            <p className="text-sm">
              <strong>{current.word.word}</strong>: {current.word.vi}
            </p>
            <Button variant="primary" onClick={next}>
              Tiếp tục →
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
