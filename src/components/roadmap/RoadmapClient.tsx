"use client";

import Link from "next/link";
import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LEVELS } from "@/lib/constants";
import type { CefrLevel } from "@/types/content";

export interface RoadmapLevelStats {
  level: CefrLevel;
  lessonIds: string[];
  wordCount: number;
  grammarSlugs: string[];
}

interface RoadmapClientProps {
  stats: RoadmapLevelStats[];
}

export function RoadmapClient({ stats }: RoadmapClientProps) {
  const { progress } = useProgress();
  const totalLessons = stats.reduce((s, item) => s + item.lessonIds.length, 0);
  const doneLessons = stats.reduce(
    (s, item) => s + item.lessonIds.filter((id) => progress.lessonsDone.includes(id)).length,
    0,
  );

  return (
    <div className="space-y-6">
      <Card className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
          <span>Tổng tiến độ lộ trình A1 → B2</span>
          <span>
            {doneLessons} / {totalLessons} bài từ vựng
          </span>
        </div>
        <ProgressBar value={doneLessons} max={totalLessons} />
      </Card>

      {/* Bước 0: IPA */}
      <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge className="bg-accent">Bước 0 · Nền tảng</Badge>
          <h2 className="mt-2 text-2xl font-bold">Làm quen 44 âm IPA</h2>
          <p className="mt-1 text-sm text-muted">
            Học đọc phiên âm chuẩn trước để tự phát âm chính xác bất kỳ từ tiếng Anh mới nào.
          </p>
        </div>
        <Link href="/pronunciation" className="group neo-btn min-h-[44px] shrink-0 bg-ink px-5 py-2.5 text-sm text-card">
          Mở bảng IPA <span className="arrow-nudge">→</span>
        </Link>
      </Card>

      {/* 4 chặng A1 - B2 */}
      <div className="motion-stagger space-y-4">
        {LEVELS.map((info, idx) => {
          const row = stats.find((s) => s.level === info.id);
          const lessonIds = row?.lessonIds ?? [];
          const grammarSlugs = row?.grammarSlugs ?? [];
          const doneVocab = lessonIds.filter((id) => progress.lessonsDone.includes(id)).length;
          const doneGrammar = grammarSlugs.filter((slug) => Boolean(progress.grammar[slug])).length;

          return (
            <Card key={info.id} className="space-y-4 hover:-translate-y-0.5 hover:shadow-neo-lg">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={info.badgeClass}>
                      Chặng {idx + 1} · {info.id}
                    </Badge>
                    <Badge className="bg-paper">{info.cefrTag}</Badge>
                  </div>
                  <h2 className="mt-2 text-2xl font-bold">
                    {info.id} — {info.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{info.description}</p>
                </div>

                <Link
                  href={`/courses/${info.id.toLowerCase()}`}
                  className="group neo-btn min-h-[44px] shrink-0 bg-accent px-4 py-2 text-sm text-zinc-950"
                >
                  Học chặng {info.id} <span className="arrow-nudge">→</span>
                </Link>
              </div>

              <div className="flex flex-wrap gap-2">
                {info.skills.map((skill) => (
                  <span key={skill} className="rounded-lg border border-ink/30 bg-paper px-2.5 py-1 text-xs font-medium">
                    • {skill}
                  </span>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between text-xs font-semibold text-muted">
                  <span>
                    Từ vựng: {doneVocab}/{lessonIds.length} bài ({row?.wordCount ?? 0} từ)
                  </span>
                  <span>
                    Ngữ pháp: {doneGrammar}/{grammarSlugs.length} chủ điểm
                  </span>
                </div>
                <ProgressBar value={doneVocab} max={lessonIds.length} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
