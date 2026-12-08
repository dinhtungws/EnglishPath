"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { LEVELS, getLevelInfo } from "@/lib/constants";
import { cn, posLabel } from "@/lib/utils";
import type { CefrLevel, DictionaryResult } from "@/types/content";

interface DictionaryExplorerProps {
  initialTotal: number;
  initialResults: DictionaryResult[];
  partsOfSpeech: string[];
}

const PAGE_SIZE = 24;

export function DictionaryExplorer({
  initialTotal,
  initialResults,
  partsOfSpeech,
}: DictionaryExplorerProps) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<CefrLevel | "">("");
  const [pos, setPos] = useState("");
  const [offset, setOffset] = useState(0);
  const [results, setResults] = useState<DictionaryResult[]>(initialResults);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: query,
          level,
          pos,
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        const res = await fetch(`/api/dictionary?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { total: number; results: DictionaryResult[] };
        setResults(data.results);
        setTotal(data.total);
      } catch {
        // Bỏ qua request bị hủy khi người dùng gõ tiếp
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, level, pos, offset]);

  function updateFilter(fn: () => void) {
    fn();
    setOffset(0);
  }

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <input
            type="search"
            value={query}
            onChange={(e) => updateFilter(() => setQuery(e.target.value))}
            placeholder="Nhập từ tiếng Anh hoặc nghĩa tiếng Việt (vd: environment, trường học)..."
            className="neo-input w-full rounded-xl border-2 border-ink bg-paper px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-accent"
          />

          <select
            value={level}
            onChange={(e) => updateFilter(() => setLevel(e.target.value as CefrLevel | ""))}
            aria-label="Lọc theo cấp độ CEFR"
            className="neo-input cursor-pointer rounded-xl border-2 border-ink bg-paper px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">Tất cả cấp độ (A1–B2)</option>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id} — {l.name}
              </option>
            ))}
          </select>

          <select
            value={pos}
            onChange={(e) => updateFilter(() => setPos(e.target.value))}
            aria-label="Lọc theo từ loại"
            className="neo-input cursor-pointer rounded-xl border-2 border-ink bg-paper px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">Tất cả từ loại</option>
            {partsOfSpeech.map((p) => (
              <option key={p} value={p}>
                {posLabel(p)} ({p})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-muted">
          <span className={cn("inline-flex items-center gap-1.5", loading && "font-semibold text-ink")}>
            {loading ? (
              <>
                <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-ink border-t-transparent" />
                Đang tìm...
              </>
            ) : (
              `Tìm thấy ${total.toLocaleString("vi-VN")} mục từ chuẩn CEFR-J`
            )}
          </span>
          <span>Phát âm từ CMUdict · Định nghĩa từ WordNet</span>
        </div>
      </Card>

      {results.length === 0 ? (
        <Card className="motion-panel-in py-10 text-center text-muted">Không tìm thấy từ nào phù hợp.</Card>
      ) : (
        <div
          key={`${total}-${offset}-${results[0]?.w ?? "empty"}`}
          className={cn(
            "motion-stagger grid gap-3 transition-opacity duration-200 md:grid-cols-2",
            loading && "opacity-60",
          )}
        >
          {results.map((entry) => {
            const info = getLevelInfo(entry.level);
            return (
              <Card
                key={`${entry.w}-${entry.pos}`}
                className="flex flex-col justify-between gap-2 p-4 hover:-translate-y-0.5 hover:shadow-neo-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-xl font-bold">{entry.w}</span>
                      <Badge className={info.badgeClass}>{entry.level}</Badge>
                      <Badge className="bg-paper">{posLabel(entry.pos)}</Badge>
                    </div>
                    {entry.ipa ? <p className="mt-0.5 font-mono text-xs text-muted">/{entry.ipa}/</p> : null}
                  </div>
                  <SpeakButton text={entry.w} />
                </div>

                {entry.vi ? <p className="text-sm font-bold text-good">{entry.vi}</p> : null}
                {entry.def ? <p className="text-xs text-muted">{entry.def}</p> : null}
              </Card>
            );
          })}
        </div>
      )}

      {/* Phân trang */}
      {total > PAGE_SIZE ? (
        <div className="flex items-center justify-between">
          <Button disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}>
            ← Trang trước
          </Button>
          <span className="text-sm font-semibold">
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} / {total.toLocaleString("vi-VN")}
          </span>
          <Button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset((o) => o + PAGE_SIZE)}>
            Trang sau →
          </Button>
        </div>
      ) : null}
    </div>
  );
}
