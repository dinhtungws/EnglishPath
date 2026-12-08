"use client";

import { useState } from "react";
import type { LeaderboardEntry } from "@/app/api/leaderboard/route";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn, formatNumber } from "@/lib/utils";
import type { PvpRankingRow } from "@/server/repos/rankings-view";

interface LeaderboardClientProps {
  byXp: LeaderboardEntry[];
  byStreak: LeaderboardEntry[];
  byRank: PvpRankingRow[];
}

export function LeaderboardClient({ byXp, byStreak, byRank }: LeaderboardClientProps) {
  const [tab, setTab] = useState<"rank" | "xp" | "streak">("rank");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("rank")}
          className={cn("neo-btn px-4 py-2 text-sm", tab === "rank" ? "bg-ink text-card" : "bg-card text-ink")}
        >
          ⚔️ Rank Đấu trí (PvP)
        </button>
        <button
          type="button"
          onClick={() => setTab("xp")}
          className={cn("neo-btn px-4 py-2 text-sm", tab === "xp" ? "bg-ink text-card" : "bg-card text-ink")}
        >
          ⚡ Tổng XP
        </button>
        <button
          type="button"
          onClick={() => setTab("streak")}
          className={cn("neo-btn px-4 py-2 text-sm", tab === "streak" ? "bg-ink text-card" : "bg-card text-ink")}
        >
          🔥 Chuỗi ngày học
        </button>
      </div>

      <div key={tab} className="motion-panel-in">
      {tab === "rank" ? (
        byRank.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted">
            Chưa có đấu sĩ nào trên bảng xếp hạng PvP. Đăng nhập bằng Gmail và tham gia Đấu trí để leo Rank!
          </Card>
        ) : (
          <Card className="overflow-hidden p-0">
            <ul className="motion-stagger divide-y-2 divide-ink/15">
              {byRank.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="row-interactive flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink text-sm font-bold",
                        idx === 0 && "bg-amber-300 text-zinc-950",
                        idx === 1 && "bg-zinc-200 text-zinc-950",
                        idx === 2 && "bg-orange-200 text-zinc-950",
                        idx > 2 && "bg-paper text-ink",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <UserAvatar name={entry.name} image={entry.image} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold">{entry.name}</p>
                        <Badge className={entry.tier.badgeClass}>
                          {entry.tier.icon} {entry.tier.name}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {entry.wins}T – {entry.losses}B – {entry.draws}H
                        {entry.winStreak >= 2 ? ` · 🔥 Chuỗi ${entry.winStreak} thắng` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-display text-lg font-bold">
                    {formatNumber(entry.rating)} RP
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )
      ) : (tab === "xp" ? byXp : byStreak).length === 0 ? (
        <Card className="py-10 text-center text-sm text-muted">
          Chưa có học viên nào đăng nhập công khai trên bảng xếp hạng. Hãy đăng nhập bằng Gmail và học bài đầu tiên để
          giữ vị trí số 1!
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="motion-stagger divide-y-2 divide-ink/15">
            {(tab === "xp" ? byXp : byStreak).map((entry, idx) => (
              <li key={entry.id} className="row-interactive flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink text-sm font-bold",
                      idx === 0 && "bg-amber-300 text-zinc-950",
                      idx === 1 && "bg-zinc-200 text-zinc-950",
                      idx === 2 && "bg-orange-200 text-zinc-950",
                      idx > 2 && "bg-paper text-ink",
                    )}
                  >
                    {idx + 1}
                  </span>
                  <UserAvatar name={entry.name} image={entry.image} size="md" />
                  <div>
                    <p className="font-bold">{entry.name}</p>
                    <p className="text-xs text-muted">{entry.lessonsDone} bài hoàn thành</p>
                  </div>
                </div>

                <div className="text-right font-display text-lg font-bold">
                  {tab === "xp" ? `⚡ ${formatNumber(entry.xp)} XP` : `🔥 ${entry.streak} ngày`}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      </div>
    </div>
  );
}
