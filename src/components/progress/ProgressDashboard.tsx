"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LEVELS } from "@/lib/constants";
import { levelFromXp } from "@/lib/progress-ops";
import { formatNumber } from "@/lib/utils";
import type { CefrLevel } from "@/types/content";
import { ActivityHeatmap } from "./ActivityHeatmap";

interface ProgressDashboardProps {
  lessonIdsByLevel: Record<CefrLevel, string[]>;
  totalWords: number;
  totalLessons: number;
  totalGrammar: number;
  isSignedIn: boolean;
}

export function ProgressDashboard({
  lessonIdsByLevel,
  totalWords,
  totalLessons,
  totalGrammar,
  isSignedIn,
}: ProgressDashboardProps) {
  const { progress, streak, dueCount, masteredCount, syncing } = useProgress();
  const rank = levelFromXp(progress.xp);
  const learnedWords = Object.keys(progress.words).length;
  const grammarDone = Object.keys(progress.grammar).length;

  return (
    <div className="space-y-6">
      {!isSignedIn ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 bg-amber-100 text-zinc-950">
          <p className="text-sm font-semibold">
            Tiến độ hiện chỉ lưu trên trình duyệt này. Đăng nhập bằng Gmail để đồng bộ đa thiết bị và lên bảng xếp hạng.
          </p>
          <Link href="/login?callbackUrl=/progress" className="neo-btn bg-ink px-4 py-1.5 text-xs text-white">
            Đăng nhập Gmail
          </Link>
        </Card>
      ) : null}

      {/* 4 thẻ chỉ số chính */}
      <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Cấp độ & XP</p>
          <p className="mt-1 font-display text-3xl font-bold">
            Lv.{rank.level} · {formatNumber(progress.xp)} XP
          </p>
          <ProgressBar value={rank.current} max={rank.needed} className="mt-2" barClass="bg-accent" />
          <p className="mt-1 text-[11px] text-muted">
            Còn {formatNumber(rank.needed - rank.current)} XP lên Lv.{rank.level + 1}
          </p>
        </Card>

        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Chuỗi ngày học</p>
          <p className="mt-1 font-display text-3xl font-bold text-brand">🔥 {streak} ngày</p>
          <p className="mt-2 text-xs text-muted">Kỷ lục: {progress.streak.best} ngày liên tiếp</p>
        </Card>

        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Từ vựng đã luyện</p>
          <p className="mt-1 font-display text-3xl font-bold text-good">
            {learnedWords} / {totalWords}
          </p>
          <p className="mt-2 text-xs text-muted">
            Thuộc lâu dài: {masteredCount} · Cần ôn: {dueCount}
          </p>
        </Card>

        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Bài học hoàn thành</p>
          <p className="mt-1 font-display text-3xl font-bold">
            {progress.lessonsDone.length} / {totalLessons}
          </p>
          <p className="mt-2 text-xs text-muted">
            Ngữ pháp đã làm: {grammarDone}/{totalGrammar} {syncing ? "· Đang đồng bộ..." : ""}
          </p>
        </Card>
      </div>

      {/* Heatmap 16 tuần */}
      <Card className="space-y-3">
        <h2 className="text-xl font-bold">Lịch sử luyện tập 16 tuần gần nhất</h2>
        <ActivityHeatmap activity={progress.activity} weeks={16} />
      </Card>

      {/* Tiến độ theo cấp độ */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Hoàn thành theo cấp độ CEFR</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {LEVELS.map((info) => {
            const ids = lessonIdsByLevel[info.id] ?? [];
            const done = ids.filter((id) => progress.lessonsDone.includes(id)).length;
            return (
              <div key={info.id} className="space-y-1.5 rounded-xl border-2 border-ink/20 bg-paper p-3">
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="flex items-center gap-2">
                    <Badge className={info.badgeClass}>{info.id}</Badge>
                    {info.name}
                  </span>
                  <span>
                    {done}/{ids.length} bài
                  </span>
                </div>
                <ProgressBar value={done} max={ids.length} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
