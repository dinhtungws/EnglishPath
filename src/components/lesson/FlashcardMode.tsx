"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { shuffle } from "@/lib/shuffle";
import { speakEnglish } from "@/lib/speech";
import { cn, posLabel } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface FlashcardModeProps {
  words: VocabWord[];
  onFinish?: () => void;
}

export function FlashcardMode({ words, onFinish }: FlashcardModeProps) {
  const { recordWord } = useProgress();
  const { accent } = useThemePrefs();

  const [deck, setDeck] = useState<VocabWord[]>(words);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [known, setKnown] = useState(0);
  const [done, setDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = deck[index];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (autoSpeak && current && !done) {
      speakEnglish(current.word, { accent });
    }
  }, [index, deck, autoSpeak, accent, current, done]);

  const grade = useCallback(
    (isKnown: boolean) => {
      if (!current || exitDir !== null) return;
      recordWord(current.id, isKnown);
      if (isKnown) setKnown((k) => k + 1);
      setExitDir(isKnown ? "right" : "left");

      timerRef.current = setTimeout(() => {
        setExitDir(null);
        if (index + 1 >= deck.length) {
          setDone(true);
          onFinish?.();
        } else {
          setIndex((i) => i + 1);
          setFlipped(false);
        }
      }, 175);
    },
    [current, exitDir, index, deck.length, recordWord, onFinish],
  );

  // Phím tắt: Space lật thẻ, mũi tên trái/phải chấm Chưa thuộc / Đã thuộc
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (done || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.code === "Space") {
        event.preventDefault();
        setFlipped((f) => !f);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        grade(false);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        grade(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [done, grade]);

  function restart(doShuffle: boolean) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setExitDir(null);
    setDeck(doShuffle ? shuffle(words) : words);
    setIndex(0);
    setFlipped(false);
    setKnown(0);
    setDone(false);
  }

  if (done) {
    return (
      <Card className="motion-panel-in mx-auto max-w-xl text-center">
        <p className="motion-celebrate text-4xl">🎉</p>
        <h2 className="mt-3 text-2xl font-bold">Hoàn thành lượt Flashcard!</h2>
        <p className="mt-2 text-muted">
          Bạn đánh dấu đã thuộc <strong className="text-ink">{known}/{deck.length}</strong> từ. Các từ chưa thuộc đã
          được đưa vào hàng đợi Ôn tập SRS.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="primary" onClick={() => restart(true)}>
            Xáo trộn & học lại
          </Button>
          <Button onClick={() => restart(false)}>Học lại theo thứ tự</Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-bold">
          Thẻ {index + 1} / {deck.length}
        </span>
        <div className="flex items-center gap-2">
          <label className="neo-surface inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-ink bg-card px-2.5 py-1 text-xs font-semibold hover:bg-paper">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="accent-ink"
            />
            Tự đọc
          </label>
          <Button size="sm" onClick={() => restart(true)}>
            🔀 Xáo trộn
          </Button>
        </div>
      </div>

      <ProgressBar value={index} max={deck.length} />

      <div
        key={`${current.id}-${index}`}
        className={cn(
          "flip-scene",
          exitDir === "left" && "flash-card-exit-left",
          exitDir === "right" && "flash-card-exit-right",
          exitDir === null && "flash-card-enter",
        )}
      >
        <div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={`Thẻ từ ${current.word}. Nhấn để lật xem nghĩa.`}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setFlipped((f) => !f);
          }}
          className={cn("flip-card group focus:outline-none", flipped && "is-flipped")}
        >
          {/* Mặt trước */}
          <div
            aria-hidden={flipped}
            className={cn(
              "flip-face neo-card flex min-h-[300px] flex-col items-center justify-center p-6 text-center group-hover:shadow-neo-lg",
              flipped && "pointer-events-none",
            )}
          >
            <Badge className="bg-paper">{posLabel(current.pos)}</Badge>
            <p className="mt-4 font-display text-4xl font-bold sm:text-5xl">{current.word}</p>
            {current.ipa ? <p className="mt-2 font-mono text-base text-muted">/{current.ipa}/</p> : null}
            <div className="mt-5">
              <SpeakButton text={current.word} label="Nghe phát âm" />
            </div>
            <p className="mt-6 text-xs text-muted">Nhấn vào thẻ hoặc phím Space để lật 3D xem nghĩa</p>
          </div>

          {/* Mặt sau */}
          <div
            aria-hidden={!flipped}
            className={cn(
              "flip-face flip-face-back neo-card flex min-h-[300px] flex-col items-center justify-center p-6 text-center group-hover:shadow-neo-lg",
              !flipped && "pointer-events-none",
            )}
          >
            <div className="w-full space-y-4">
              <div className="flex items-center justify-center gap-2">
                <span className="font-display text-2xl font-bold">{current.word}</span>
                <SpeakButton text={current.word} />
              </div>
              <p className="text-2xl font-bold text-good">{current.vi}</p>
              {current.definition ? (
                <p className="text-xs italic text-muted">{current.definition}</p>
              ) : null}
              <div className="rounded-xl border-2 border-ink/20 bg-paper p-3 text-left text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{current.example}</p>
                    <p className="mt-1 text-xs text-muted">{current.exampleVi}</p>
                  </div>
                  <SpeakButton text={current.example} className="shrink-0" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="bad" size="lg" disabled={exitDir !== null} onClick={() => grade(false)}>
          ← Chưa thuộc
        </Button>
        <Button variant="good" size="lg" disabled={exitDir !== null} onClick={() => grade(true)}>
          Đã thuộc →
        </Button>
      </div>
    </div>
  );
}
