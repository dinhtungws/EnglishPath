"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { MAX_TAB_WARNINGS } from "@/lib/anti-cheat";
import { getRankTier } from "@/lib/ranking";
import { formatNumber } from "@/lib/utils";
import type { PublicPvpMatch } from "@/server/pvp/types";
import type { PlayerPvpStats } from "@/server/repos/pvp";
import type { PvpRankingRow } from "@/server/repos/rankings-view";
import type { CefrLevel } from "@/types/content";
import type { SessionUser } from "@/types/user";
import { ARENA_FLAT_DAMAGE, ARENA_TOTAL_ROUNDS, BATTLE_MAPS } from "./battle-data";
import type { BattleHero } from "./types";

interface PvpPanelProps {
  user: SessionUser | null;
  level: CefrLevel;
  hero: BattleHero;
  myStats: PlayerPvpStats | null;
  topRankings: PvpRankingRow[];
  onEnterMatch: (matchId: string, initial?: PublicPvpMatch) => void;
}

export function PvpPanel({
  user,
  level,
  hero,
  myStats,
  topRankings,
  onEnterMatch,
}: PvpPanelProps) {
  const [queued, setQueued] = useState(false);
  const [queueSeconds, setQueueSeconds] = useState(0);
  const [roomCode, setRoomCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rankings, setRankings] = useState<PvpRankingRow[]>(topRankings);

  const activeMap = BATTLE_MAPS[level];
  const tier = myStats ? getRankTier(myStats.rating) : getRankTier(1000);

  // Kiểm tra trận đang dở hoặc ghép trận khi đang trong hàng chờ
  useEffect(() => {
    if (!user || !queued) return;
    const poll = setInterval(async () => {
      try {
        const res = await fetch("/api/pvp/queue", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { queued: boolean; matchId: string | null };
        if (data.matchId) {
          setQueued(false);
          onEnterMatch(data.matchId);
        } else if (!data.queued) {
          setQueued(false);
        }
      } catch {
        // Thử lại nhịp sau
      }
    }, 800);
    const tick = setInterval(() => setQueueSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [user, queued, onEnterMatch]);

  // Làm mới bảng xếp hạng mini khi quay lại sảnh
  useEffect(() => {
    let active = true;
    fetch("/api/pvp/rankings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { rankings?: PvpRankingRow[] } | null) => {
        if (active && data?.rankings) setRankings(data.rankings.slice(0, 6));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function findMatch() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/pvp/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, heroId: hero.id }),
      });
      const data = (await res.json()) as {
        status?: "matched" | "queued";
        matchId?: string;
        match?: PublicPvpMatch;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Không thể vào hàng chờ ghép trận.");
        return;
      }
      if (data.status === "matched" && data.matchId) {
        onEnterMatch(data.matchId, data.match);
      } else {
        setQueueSeconds(0);
        setQueued(true);
      }
    } finally {
      setBusy(false);
    }
  }

  async function cancelQueue() {
    setQueued(false);
    await fetch("/api/pvp/queue", { method: "DELETE" }).catch(() => undefined);
  }

  async function createPrivateRoom() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/pvp/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, heroId: hero.id }),
      });
      const data = (await res.json()) as { matchId?: string; match?: PublicPvpMatch; error?: string };
      if (!res.ok || !data.matchId) {
        setError(data.error ?? "Không thể tạo phòng.");
        return;
      }
      onEnterMatch(data.matchId, data.match);
    } finally {
      setBusy(false);
    }
  }

  async function joinPrivateRoom(e: FormEvent) {
    e.preventDefault();
    if (!roomCode.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/pvp/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: roomCode.trim().toUpperCase(), heroId: hero.id }),
      });
      const data = (await res.json()) as { matchId?: string; match?: PublicPvpMatch; error?: string };
      if (!res.ok || !data.matchId) {
        setError(data.error ?? "Mã phòng không hợp lệ.");
        return;
      }
      onEnterMatch(data.matchId, data.match);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      {/* Cột trái: Ghép trận / Phòng riêng */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">⚔️ Đấu trường PvP 1v1 (Xếp hạng Elo)</h2>
            <p className="text-xs text-muted">
              Bản đồ đang chọn: <strong>{activeMap.level} · {activeMap.name}</strong> · Nhân vật:{" "}
              <strong>{hero.name}</strong>
            </p>
          </div>
          {user && myStats ? (
            <Badge className={tier.badgeClass}>
              {tier.icon} {tier.name} · {formatNumber(myStats.rating)} RP
            </Badge>
          ) : null}
        </div>

        {!user ? (
          <div className="space-y-3 rounded-xl border-2 border-ink bg-amber-50 p-4 text-zinc-950">
            <p className="text-sm font-bold">🔒 Đăng nhập bằng Gmail để đấu PvP & tích điểm Rank</p>
            <p className="text-xs text-zinc-700">
              Hệ thống dùng tài khoản Gmail để ghép trận ngẫu nhiên, tạo phòng đấu với bạn bè, lưu điểm Elo và đổi
              avatar / tên hiển thị.
            </p>
            <Link
              href="/login?callbackUrl=/battle"
              className="neo-btn bg-ink px-4 py-2 text-xs text-white"
            >
              Đăng nhập bằng Gmail ngay →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Thông tin cá nhân & link đổi avatar/tên */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink/20 bg-paper p-3">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.name} image={user.image} size="md" />
                <div>
                  <p className="text-sm font-bold">{user.name}</p>
                  <p className="text-xs text-muted">
                    {myStats
                      ? `${myStats.wins} thắng · ${myStats.losses} thua · ${myStats.draws} hòa (Đỉnh: ${myStats.bestRating} RP)`
                      : "Khởi điểm 1.000 RP"}
                  </p>
                </div>
              </div>
              <Link href="/settings" className="text-xs font-bold underline">
                Đổi tên / Avatar
              </Link>
            </div>

            {/* Ghép trận ngẫu nhiên */}
            {queued ? (
              <div className="motion-panel-in flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-amber-100 p-4 text-zinc-950">
                <div className="flex items-center gap-3">
                  <span className="pvp-radar-dot shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold">Đang tìm đối thủ cấp {level}... ({queueSeconds}s)</p>
                    <p className="text-xs text-zinc-700">Hệ thống ưu tiên ghép người có điểm RP gần bạn nhất.</p>
                  </div>
                </div>
                <Button size="sm" variant="bad" onClick={() => void cancelQueue()}>
                  Huỷ tìm trận
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <Button variant="bad" size="lg" disabled={busy} onClick={() => void findMatch()} className="flex-1">
                  ⚔️ Tìm đối thủ ngẫu nhiên ({level})
                </Button>
                <Button variant="accent" size="lg" disabled={busy} onClick={() => void createPrivateRoom()}>
                  🏠 Tạo phòng đấu với bạn
                </Button>
              </div>
            )}

            {/* Nhập mã phòng */}
            <form onSubmit={joinPrivateRoom} className="flex flex-wrap gap-2 border-t-2 border-ink/10 pt-3">
              <input
                type="text"
                value={roomCode}
                maxLength={6}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="Nhập mã phòng 6 ký tự (vd: AB3K9Z)"
                className="neo-input min-w-[200px] flex-1 rounded-xl border-2 border-ink bg-paper px-3 py-2 font-mono text-sm font-bold uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <Button type="submit" variant="primary" disabled={busy || roomCode.trim().length < 4}>
                Vào phòng →
              </Button>
            </form>

            {error ? (
              <p className="motion-shake rounded-lg border-2 border-ink bg-rose-100 px-3 py-2 text-xs font-bold text-zinc-950">
                ⚠️ {error}
              </p>
            ) : null}
          </div>
        )}

        {/* Luật công bằng / chống gian lận */}
        <div className="rounded-xl border-2 border-dashed border-ink/40 bg-paper p-3 text-xs text-muted">
          <p className="font-bold text-ink">🛡️ Luật đấu trường công bằng & chống gian lận (kiểm soát trên Server):</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>
              Mỗi trận gồm <strong>{ARENA_TOTAL_ROUNDS} câu hỏi</strong>: <strong>ai trả lời đúng trước</strong> sẽ
              giành toàn quyền tấn công câu đó!
            </li>
            <li>
              <strong>Không bạo kích</strong> — mọi nhân vật và mọi đòn tấn công đều gây đồng đều{" "}
              <strong>{ARENA_FLAT_DAMAGE} sát thương</strong> (chọn 1 lần duy nhất mỗi câu).
            </li>
            <li>
              <strong>Chuyển tab / rời cửa sổ trình duyệt:</strong> tự động chấm <strong>sai</strong> câu đang trả lời
              (-{ARENA_FLAT_DAMAGE} HP). Rời quá <strong>{MAX_TAB_WARNINGS} lần</strong> sẽ{" "}
              <strong>tự động xử thua</strong> & trừ điểm Rank!
            </li>
          </ul>
        </div>
      </Card>

      {/* Cột phải: BXH Rank PvP mini */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">🏆 Top Rank PvP</h3>
          <Link href="/leaderboard" className="text-xs font-bold underline">
            Xem tất cả →
          </Link>
        </div>

        {rankings.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-ink/25 bg-paper py-8 text-center text-xs text-muted">
            Chưa có người chơi trên bảng Rank. Đăng nhập & đấu trận đầu tiên để giữ Top 1!
          </p>
        ) : (
          <ul className="divide-y divide-ink/15">
            {rankings.map((row, idx) => (
              <li key={row.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-ink bg-paper text-xs font-bold">
                    {idx + 1}
                  </span>
                  <UserAvatar name={row.name} image={row.image} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{row.name}</p>
                    <p className="text-[11px] text-muted">
                      {row.tier.icon} {row.tier.name} · {row.wins}T/{row.losses}B
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-display text-sm font-bold">{formatNumber(row.rating)} RP</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
