"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LessonMinigame } from "./LessonMinigame";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { shuffle } from "@/lib/shuffle";
import { speakEnglish } from "@/lib/speech";
import { isSameAnswer, splitWords } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface ListenBuildModeProps {
  words: VocabWord[];
}

interface Token {
  id: string;
  text: string;
}

function makeTokens(sentence: string): Token[] {
  return shuffle(splitWords(sentence).map((text, idx) => ({ id: `${idx}-${text}`, text })));
}

export function ListenBuildMode({ words }: ListenBuildModeProps) {
  const { recordWord } = useProgress();
  const { accent } = useThemePrefs();

  const [deck, setDeck] = useState<VocabWord[]>(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [bank, setBank] = useState<Token[]>(() => (deck[0] ? makeTokens(deck[0].example) : []));
  const [picked, setPicked] = useState<Token[]>([]);
  const [status, setStatus] = useState<"correct" | "wrong" | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const current = deck[index];

  useEffect(() => {
    if (current && !done) {
      speakEnglish(current.example, { accent, rate });
    }
  }, [current, done, accent, rate]);

  function pickToken(token: Token) {
    if (status !== null) return;
    setBank((b) => b.filter((t) => t.id !== token.id));
    setPicked((p) => [...p, token]);
  }

  function unpickToken(token: Token) {
    if (status !== null) return;
    setPicked((p) => p.filter((t) => t.id !== token.id));
    setBank((b) => [...b, token]);
  }

  function check() {
    if (!current || status !== null) return;
    const assembled = picked.map((t) => t.text).join(" ");
    const ok = isSameAnswer(assembled, current.example);
    setStatus(ok ? "correct" : "wrong");
    if (ok) setScore((s) => s + 1);
    recordWord(current.id, ok);
  }

  function next() {
    if (index + 1 >= deck.length) {
      setDone(true);
    } else {
      const nextIdx = index + 1;
      setIndex(nextIdx);
      setBank(makeTokens(deck[nextIdx].example));
      setPicked([]);
      setStatus(null);
    }
  }

  // AUTO_ADVANCE_3S: tự động chuyển câu tiếp theo sau 3 giây khi đã chốt đáp án
  useEffect(() => {
    if (!(status !== null)) return;
    const t = setTimeout(() => {
      next();
    }, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, index]);

  function restart() {
    const fresh = shuffle(words);
    setDeck(fresh);
    setIndex(0);
    setBank(fresh[0] ? makeTokens(fresh[0].example) : []);
    setPicked([]);
    setStatus(null);
    setScore(0);
    setDone(false);
  }

  if (!current || done) {
    return (
      <Card className="motion-panel-in mx-auto max-w-xl text-center">
        <p className="motion-celebrate text-4xl">🎧</p>
        <h2 className="mt-3 text-2xl font-bold">Xong phần Nghe ghép câu!</h2>
        <p className="mt-2 text-muted">
          Bạn ghép đúng <strong className="text-ink">{score}/{deck.length}</strong> câu.
        </p>
        <Button variant="primary" className="mt-6" onClick={restart}>
          Luyện nghe lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          Câu {index + 1} / {deck.length}
        </span>
        <span key={score} className="motion-pop inline-block text-good">
          Đúng: {score}
        </span>
      </div>
      <ProgressBar value={index} max={deck.length} />

      <LessonMinigame
        mode="listen"
        score={score}
        total={deck.length}
        outcome={status}
        stepKey={index}
      />

      <Card key={index} className="motion-panel-in space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SpeakButton text={current.example} rate={rate} label="Nghe câu" className="px-4 py-2" />
            <Button size="sm" onClick={() => setRate((r) => (r === 0.95 ? 0.72 : 0.95))}>
              Tốc độ: {rate === 0.95 ? "1x" : "0.7x"}
            </Button>
          </div>
          <span className="text-xs text-muted">Nghĩa: {current.exampleVi}</span>
        </div>

        {/* Vùng ghép câu */}
        <div
          className={cn(
            "min-h-[68px] rounded-xl border-2 border-dashed border-ink bg-paper p-3 transition-colors duration-200",
            status === "correct" && "motion-correct border-solid bg-emerald-100 text-zinc-950",
            status === "wrong" && "motion-wrong border-solid bg-rose-100 text-zinc-950",
          )}
        >
          {picked.length === 0 ? (
            <p className="text-center text-xs text-muted">Nhấn vào các từ bên dưới để ghép thành câu hoàn chỉnh</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {picked.map((token) => (
                <button
                  key={token.id}
                  type="button"
                  onClick={() => unpickToken(token)}
                  className="motion-chip-in neo-btn bg-accent px-3 py-1.5 text-sm text-zinc-950"
                >
                  {token.text}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Ngân hàng từ */}
        <div className="flex flex-wrap gap-2">
          {bank.map((token) => (
            <button
              key={token.id}
              type="button"
              onClick={() => pickToken(token)}
              className="motion-chip-in neo-btn bg-card px-3 py-1.5 text-sm"
            >
              {token.text}
            </button>
          ))}
        </div>

        {status === null ? (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              onClick={() => {
                setBank(makeTokens(current.example));
                setPicked([]);
              }}
            >
              Đặt lại
            </Button>
            <Button variant="primary" disabled={picked.length === 0} onClick={check}>
              Kiểm tra
            </Button>
          </div>
        ) : (
          <div className="motion-feedback-bar flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/15 pt-4">
            <div>
              <p className={cn("font-bold", status === "correct" ? "text-good" : "text-bad")}>
                {status === "correct" ? "✓ Tuyệt vời! +1 XP" : "✗ Chưa khớp hoàn toàn."}
              </p>
              <p className="text-sm text-ink">{current.example}</p>
            </div>
            <Button variant="primary" onClick={next}>
              Tiếp tục →
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
