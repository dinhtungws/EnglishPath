"use client";

import { useMemo } from "react";
import { addDays, todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface ActivityHeatmapProps {
  activity: Record<string, number>;
  weeks?: number;
}

function cellColor(count: number): string {
  if (count <= 0) return "bg-paper";
  if (count < 5) return "bg-emerald-200";
  if (count < 15) return "bg-emerald-400";
  if (count < 30) return "bg-emerald-500";
  return "bg-emerald-700";
}

export function ActivityHeatmap({ activity, weeks = 16 }: ActivityHeatmapProps) {
  const days = useMemo(() => {
    const totalDays = weeks * 7;
    const today = todayKey();
    const list: Array<{ day: string; count: number }> = [];
    for (let offset = totalDays - 1; offset >= 0; offset--) {
      const day = addDays(today, -offset);
      list.push({ day, count: activity[day] ?? 0 });
    }
    return list;
  }, [activity, weeks]);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto pb-1">
        <div
          className="grid auto-cols-max grid-flow-col grid-rows-7 gap-1.5"
          aria-label="Biểu đồ hoạt động học tập"
        >
          {days.map((item) => (
            <div
              key={item.day}
              title={`${item.day}: ${item.count} lượt luyện tập`}
              className={cn("heatmap-cell relative h-4 w-4 rounded border border-ink/40", cellColor(item.count))}
            />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-end gap-1.5 text-xs text-muted">
        <span>Ít</span>
        <span className="h-3.5 w-3.5 rounded border border-ink/40 bg-paper" />
        <span className="h-3.5 w-3.5 rounded border border-ink/40 bg-emerald-200" />
        <span className="h-3.5 w-3.5 rounded border border-ink/40 bg-emerald-400" />
        <span className="h-3.5 w-3.5 rounded border border-ink/40 bg-emerald-600" />
        <span>Nhiều</span>
      </div>
    </div>
  );
}
