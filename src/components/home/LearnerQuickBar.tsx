"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/ProgressProvider";
import { BrainIcon, CheckCircleIcon, FlameIcon, ZapIcon } from "@/components/ui/Icons";
import { formatNumber } from "@/lib/utils";

interface LearnerQuickBarProps {
  totalLessons: number;
}

/** Thanh tóm tắt nhanh tiến độ cá nhân (streak, XP, từ đã thuộc, SRS) giúp quay lại học trong 1 chạm. */
export function LearnerQuickBar({ totalLessons }: LearnerQuickBarProps) {
  const { progress, streak, dueCount, masteredCount } = useProgress();
  const doneCount = progress.lessonsDone.length;

  const primaryCta =
    dueCount > 0
      ? { href: "/review", label: `Ôn ngay ${dueCount} thẻ SRS`, tone: "bg-brand text-white" }
      : doneCount > 0
        ? { href: "/roadmap", label: "Tiếp tục lộ trình", tone: "bg-accent text-zinc-950" }
        : { href: "/lessons/a1-01", label: "Học thử A1 Bài 1", tone: "bg-accent text-zinc-950" };

  return (
    <section
      aria-label="Tóm tắt tiến độ học tập hôm nay"
      className="neo-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-6"
    >
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-amber-200 text-amber-900 shadow-neo-sm">
            <FlameIcon className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg font-bold">{streak} ngày</p>
            <p className="text-[11px] font-semibold text-muted">Chuỗi học</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-indigo-200 text-indigo-950 shadow-neo-sm">
            <ZapIcon className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg font-bold">{formatNumber(progress.xp)} XP</p>
            <p className="text-[11px] font-semibold text-muted">Điểm tích luỹ</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-emerald-950 shadow-neo-sm">
            <CheckCircleIcon className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg font-bold">
              {doneCount}/{totalLessons}
            </p>
            <p className="text-[11px] font-semibold text-muted">Bài hoàn thành</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-rose-200 text-rose-950 shadow-neo-sm">
            <BrainIcon className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg font-bold">{masteredCount} từ</p>
            <p className="text-[11px] font-semibold text-muted">Đã thuộc sâu</p>
          </div>
        </div>
      </div>

      <Link href={primaryCta.href} className={`neo-btn min-h-[44px] shrink-0 px-4 py-2 text-sm ${primaryCta.tone}`}>
        {primaryCta.label} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
