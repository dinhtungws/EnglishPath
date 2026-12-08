"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { REVIEW_SESSION_SIZE } from "@/lib/constants";
import { todayKey } from "@/lib/dates";
import { bucketOf, isDue } from "@/lib/srs";
import { cn, posLabel } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface SrsReviewSessionProps {
  allWords: VocabWord[];
}

export function SrsReviewSession({ allWords }: SrsReviewSessionProps) {
  const { progress, recordWord } = useProgress();
  const [studying, setStudying] = useState(false);
  const [queue, setQueue] = useState<VocabWord[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const [doneCount, setDoneCount] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const today = todayKey();

  const stats = useMemo(() => {
    const counts = { due: 0, new: 0, learning: 0, mastered: 0, total: 0 };
    for (const card of Object.values(progress.words)) {
      counts.total += 1;
      counts[bucketOf(card, today)] += 1;
    }
    return counts;
  }, [progress.words, today]);

  const dueWords = useMemo(() => {
    const byId = new Map(allWords.map((w) => [w.id, w]));
    const list: VocabWord[] = [];
    for (const [id, card] of Object.entries(progress.words)) {
      if (isDue(card, today)) {
        const found = byId.get(id);
        if (found) list.push(found);
      }
    }
    return list;
  }, [allWords, progress.words, today]);

  function startReview() {
    setQueue(dueWords.slice(0, REVIEW_SESSION_SIZE));
    setIndex(0);
    setFlipped(false);
    setDoneCount(0);
    setStudying(true);
  }

  function grade(correct: boolean) {
    const current = queue[index];
    if (!current || exitDir !== null) return;
    recordWord(current.id, correct);
    setDoneCount((c) => c + 1);
    setExitDir(correct ? "right" : "left");
    timerRef.current = setTimeout(() => {
      setExitDir(null);
      if (index + 1 >= queue.length) {
        setStudying(false);
      } else {
        setIndex((i) => i + 1);
        setFlipped(false);
      }
    }, 175);
  }

  if (studying && queue[index]) {
    const current = queue[index];
    const card = progress.words[current.id];

    return (
      <div className="motion-panel-in mx-auto max-w-xl space-y-4">
        <div className="flex items-center justify-between text-sm font-bold">
          <span>
            Ôn tập {index + 1} / {queue.length}
          </span>
          <Button size="sm" onClick={() => setStudying(false)}>
            Thoát phiên ôn
          </Button>
        </div>
        <ProgressBar value={index} max={queue.length} />

        <div
          key={`${current.id}-${index}`}
          role="button"
          tabIndex={0}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.code === "Space") {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          className={cn(
            "neo-card flex min-h-[260px] cursor-pointer flex-col items-center justify-center p-6 text-center hover:shadow-neo-lg",
            exitDir === "left" && "flash-card-exit-left",
            exitDir === "right" && "flash-card-exit-right",
            exitDir === null && "flash-card-enter",
          )}
        >
          <div className="flex items-center gap-2">
            <Badge className="bg-paper">{posLabel(current.pos)}</Badge>
            <Badge className="bg-accent/70">Hộp {card?.box ?? 1}/5</Badge>
          </div>
          <p className="mt-4 font-display text-4xl font-bold">{current.word}</p>
          {current.ipa ? <p className="mt-1 font-mono text-sm text-muted">/{current.ipa}/</p> : null}
          <div className="mt-3">
            <SpeakButton text={current.word} label="Nghe" />
          </div>

          {flipped ? (
            <div className="motion-feedback-bar mt-5 w-full space-y-2 border-t-2 border-ink/15 pt-4">
              <p className="text-xl font-bold text-good">{current.vi}</p>
              <p className="text-sm">{current.example}</p>
              <p className="text-xs text-muted">{current.exampleVi}</p>
            </div>
          ) : (
            <p className="mt-6 text-xs text-muted">Nhấn vào thẻ để xem đáp án</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="bad" size="lg" disabled={exitDir !== null} onClick={() => grade(false)}>
            Quên (về hộp 1)
          </Button>
          <Button variant="good" size="lg" disabled={exitDir !== null} onClick={() => grade(true)}>
            Nhớ (lên hộp)
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {doneCount > 0 ? (
        <Card className="motion-feedback-bar bg-emerald-100 text-zinc-950">
          <p className="font-bold">🎉 Bạn vừa ôn xong {doneCount} từ! Giữ vững nhịp độ mỗi ngày nhé.</p>
        </Card>
      ) : null}

      <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Cần ôn hôm nay</p>
          <p className="mt-1 font-display text-4xl font-bold text-brand">{stats.due}</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Mới học (hộp 1)</p>
          <p className="mt-1 font-display text-4xl font-bold">{stats.new}</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Đang ghi nhớ (hộp 2–4)</p>
          <p className="mt-1 font-display text-4xl font-bold text-amber-600">{stats.learning}</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Đã thuộc lâu dài (hộp 5)</p>
          <p className="mt-1 font-display text-4xl font-bold text-good">{stats.mastered}</p>
        </Card>
      </div>

      <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">Lịch ôn tập lặp lại ngắt quãng (Leitner 5 hộp)</h2>
          <p className="mt-1 text-sm text-muted">
            Hệ thống tự lên lịch ôn sau 1 → 3 → 7 → 14 → 30 ngày. Từ quên sẽ quay về hộp 1 để nhắc lại sớm.
          </p>
        </div>
        {dueWords.length > 0 ? (
          <Button variant="primary" size="lg" onClick={startReview}>
            Bắt đầu ôn ({Math.min(dueWords.length, REVIEW_SESSION_SIZE)} từ)
          </Button>
        ) : (
          <Link href="/roadmap" className="neo-btn bg-accent px-5 py-3 text-sm text-zinc-950">
            Học thêm bài mới →
          </Link>
        )}
      </Card>
    </div>
  );
}
