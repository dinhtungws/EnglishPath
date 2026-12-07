import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getLevelInfo } from "@/lib/constants";
import type { CefrLevel, DataMeta } from "@/types/content";

export interface CatalogLesson {
  id: string;
  level: CefrLevel;
  title: string;
  wordCount: number;
}

export interface CatalogGrammar {
  slug: string;
  level: CefrLevel;
  order: number;
  title: string;
  exerciseCount: number;
}

interface ContentCatalogViewProps {
  meta: DataMeta;
  lessons: CatalogLesson[];
  grammar: CatalogGrammar[];
}

export function ContentCatalogView({ meta, lessons, grammar }: ContentCatalogViewProps) {
  return (
    <div className="space-y-6">
      <Card className="space-y-2">
        <h2 className="text-xl font-bold">Trạng thái nguồn dữ liệu chuẩn</h2>
        <p className="text-xs text-muted">
          Sinh lúc: {new Date(meta.generatedAt).toLocaleString("vi-VN")} · Chạy lại <code>npm run data:build</code> sau
          khi chỉnh sửa file trong <code>data-sources/curated/</code>.
        </p>
        <div className="grid gap-3 pt-2 sm:grid-cols-4">
          <div className="rounded-xl border-2 border-ink/20 bg-paper p-3">
            <p className="text-xs text-muted">Từ điển CEFR-J</p>
            <p className="font-display text-2xl font-bold">{meta.dictionary.total.toLocaleString("vi-VN")}</p>
            <p className="text-[11px] text-muted">{meta.dictionary.with_ipa.toLocaleString("vi-VN")} có IPA</p>
          </div>
          <div className="rounded-xl border-2 border-ink/20 bg-paper p-3">
            <p className="text-xs text-muted">Bài từ vựng</p>
            <p className="font-display text-2xl font-bold">{meta.lessons}</p>
            <p className="text-[11px] text-muted">{meta.lessonWords} từ biên soạn</p>
          </div>
          <div className="rounded-xl border-2 border-ink/20 bg-paper p-3">
            <p className="text-xs text-muted">Ngữ pháp</p>
            <p className="font-display text-2xl font-bold">{meta.grammarTopics}</p>
            <p className="text-[11px] text-muted">{meta.grammarExercises} câu bài tập</p>
          </div>
          <div className="rounded-xl border-2 border-ink/20 bg-paper p-3">
            <p className="text-xs text-muted">Bảng IPA</p>
            <p className="font-display text-2xl font-bold">{meta.sounds} âm</p>
            <p className="text-[11px] text-muted">Xác thực CMUdict</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="text-lg font-bold">Danh sách 28 bài từ vựng</h3>
          <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1 text-sm">
            {lessons.map((l) => (
              <li key={l.id} className="flex items-center justify-between rounded-lg border border-ink/20 bg-paper px-3 py-2">
                <div className="flex items-center gap-2">
                  <Badge className={getLevelInfo(l.level).badgeClass}>{l.level}</Badge>
                  <Link href={`/lessons/${l.id}`} className="font-semibold hover:underline">
                    {l.title}
                  </Link>
                </div>
                <span className="text-xs text-muted">{l.wordCount} từ</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-lg font-bold">Danh sách 12 chuyên đề ngữ pháp</h3>
          <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-1 text-sm">
            {grammar.map((g) => (
              <li key={g.slug} className="flex items-center justify-between rounded-lg border border-ink/20 bg-paper px-3 py-2">
                <div className="flex items-center gap-2">
                  <Badge className={getLevelInfo(g.level).badgeClass}>{g.level}</Badge>
                  <Link href={`/grammar/${g.slug}`} className="font-semibold hover:underline">
                    #{g.order} {g.title}
                  </Link>
                </div>
                <span className="text-xs text-muted">{g.exerciseCount} câu</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
