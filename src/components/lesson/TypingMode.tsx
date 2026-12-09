"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LessonMinigame } from "./LessonMinigame";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { shuffle } from "@/lib/shuffle";
import { hintMask, isSameAnswer } from "@/lib/text";
import { cn, posLabel } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface TypingModeProps {
  words: VocabWord[];
}

export function TypingMode({ words }: TypingModeProps) {
  const { recordWord } = useProgress();

  const [queue, setQueue] = useState<VocabWord[]>(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = queue[index];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!current || result !== null) return;
    const ok = isSameAnswer(input, current.word);
    setResult(ok ? "correct" : "wrong");
    if (ok) setScore((s) => s + 1);
    recordWord(current.id, ok);
  }

  function advance() {
    if (index + 1 >= queue.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setInput("");
      setRevealed(0);
      setResult(null);
    }
  }

  // AUTO_ADVANCE_3S: tự động chuyển câu tiếp theo sau 3 giây khi đã chốt đáp án
  useEffect(() => {
    if (!(result !== null)) return;
    const t = setTimeout(() => {
      advance();
    }, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, index]);

  function restart() {
    setQueue(shuffle(words));
    setIndex(0);
    setInput("");
    setRevealed(0);
    setResult(null);
    setScore(0);
    setDone(false);
  }

  if (done) {
    return (
      <Card className="motion-panel-in mx-auto max-w-xl text-center">
        <p className="motion-celebrate text-4xl">⌨️</p>
        <h2 className="mt-3 text-2xl font-bold">Xong phần gõ từ!</h2>
        <p className="mt-2 text-muted">
          Bạn gõ đúng chính tả <strong className="text-ink">{score}/{queue.length}</strong> từ.
        </p>
        <Button variant="primary" className="mt-6" onClick={restart}>
          Luyện gõ lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          Từ {index + 1} / {queue.length}
        </span>
        <span key={score} className="motion-pop inline-block text-good">
          Đúng: {score}
        </span>
      </div>
      <ProgressBar value={index} max={queue.length} />

      <LessonMinigame
        mode="typing"
        score={score}
        total={queue.length}
        outcome={result}
        stepKey={index}
      />

      <Card key={index} className="motion-panel-in space-y-4">
        <div className="text-center">
          <Badge className="bg-paper">{posLabel(current.pos)}</Badge>
          <p className="mt-3 font-display text-2xl font-bold">{current.vi}</p>
          {current.definition ? <p className="mt-1 text-xs italic text-muted">{current.definition}</p> : null}
          <div className="mt-3 flex items-center justify-center gap-2">
            <SpeakButton text={current.word} label="Nghe gợi ý" />
            <Button
              size="sm"
              disabled={result !== null || revealed >= current.word.length}
              onClick={() => setRevealed((r) => Math.min(current.word.length, r + 1))}
            >
              💡 Gợi ý chữ ({revealed}/{current.word.length})
            </Button>
          </div>
          <p key={revealed} className="motion-pop mt-3 font-mono text-lg tracking-widest text-muted">
            {hintMask(current.word, revealed)}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="text"
            value={input}
            disabled={result !== null}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập từ tiếng Anh..."
            autoComplete="off"
            autoFocus
            className={cn(
              "neo-input w-full rounded-xl border-2 border-ink bg-paper px-4 py-3 text-center text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-accent",
              result === "correct" && "motion-correct bg-emerald-100 text-zinc-950",
              result === "wrong" && "motion-wrong bg-rose-100 text-zinc-950",
            )}
          />

          {result === null ? (
            <div className="flex justify-center gap-2">
              <Button type="submit" variant="primary" size="lg" disabled={!input.trim()}>
                Kiểm tra
              </Button>
              <Button
                size="lg"
                onClick={() => {
                  setResult("wrong");
                  recordWord(current.id, false);
                }}
              >
                Không nhớ
              </Button>
            </div>
          ) : (
            <div className="motion-feedback-bar flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-paper p-3">
              <div>
                <p className={cn("font-bold", result === "correct" ? "text-good" : "text-bad")}>
                  {result === "correct" ? "✓ Chính xác! +1 XP" : `✗ Đáp án đúng: ${current.word}`}
                </p>
                {current.ipa ? <p className="font-mono text-xs text-muted">/{current.ipa}/</p> : null}
              </div>
              <Button variant="primary" onClick={advance}>
                Tiếp tục →
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
}
