"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LEVEL_IDS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CefrLevel } from "@/types/content";
import { ARENA_FLAT_DAMAGE, BATTLE_HEROES, BATTLE_MAPS, pickOpponentHero } from "./battle-data";
import { playSkillSfx } from "./battle-sfx";
import { MAP_BGM_TRACKS } from "./bgm-tracks";
import { BattleSceneStacked } from "./stacked/BattleSceneStacked";
import type { ActiveTurnFx, BattleHero, FighterState } from "./types";

interface BattleLobbyProps {
  level: CefrLevel;
  hero: BattleHero;
  totalRounds: number;
  roundSeconds: number;
  previewingBgm: boolean;
  onTogglePreviewBgm: () => void;
  onSelectLevel: (level: CefrLevel) => void;
  onSelectHero: (hero: BattleHero) => void;
  onStart: () => void;
}

export function BattleLobby({
  level,
  hero,
  totalRounds,
  roundSeconds,
  previewingBgm,
  onTogglePreviewBgm,
  onSelectLevel,
  onSelectHero,
  onStart,
}: BattleLobbyProps) {
  const [previewState, setPreviewState] = useState<FighterState>("idle");
  const [oppPreviewState, setOppPreviewState] = useState<FighterState>("idle");
  const [previewDash, setPreviewDash] = useState(false);
  const [previewVfx, setPreviewVfx] = useState<ActiveTurnFx | null>(null);
  const [spinning360, setSpinning360] = useState(false);
  const [orbitTurn, setOrbitTurn] = useState(0);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    if (!spinning360) {
      setOrbitTurn(0);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setOrbitTurn((prev) => (prev + dt * 1.45) % (Math.PI * 2));
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [spinning360]);

  const activeMap = BATTLE_MAPS[level];
  const activeTrack = MAP_BGM_TRACKS[level];
  const opponent = pickOpponentHero(level, hero.id);

  useEffect(() => {
    return () => timersRef.current.forEach(clearTimeout);
  }, []);

  function clearPreviewTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }

  /** Nhấn chọn nhân vật -> cho nhân vật 3D lao lên tung chiêu 3D thật ngay trên sân khấu xem trước! */
  function triggerPreview(target: BattleHero) {
    onSelectHero(target);
    clearPreviewTimers();
    const seq = Date.now();
    setPreviewState("dash");
    setPreviewDash(true);

    timersRef.current.push(
      setTimeout(() => {
        setPreviewState("attack");
        setOppPreviewState("hurt");
        setPreviewVfx({
          seq,
          attacker: "player",
          heroId: target.id,
          damage: ARENA_FLAT_DAMAGE,
          heal: 0,
          isCrit: false,
        });
        playSkillSfx(target.id, false);
      }, 170),
    );
    timersRef.current.push(
      setTimeout(() => {
        setPreviewDash(false);
        setPreviewState("idle");
        setOppPreviewState("idle");
        setPreviewVfx(null);
      }, 860),
    );
  }

  return (
    <div className="space-y-6">
      {/* Khung xem trước sân đấu Sprite-Stacking 3D trực tiếp (tách thanh điều khiển khỏi sân -> không che trên mobile) */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-[#FAF6EE] px-3 py-2 text-zinc-950 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="shrink-0 rounded-md border-2 border-ink bg-accent px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm">
              SPRITE STACK 3D · {activeMap.level}
            </span>
            <span className="max-w-[175px] truncate rounded-md border-2 border-ink bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm sm:max-w-none sm:px-2.5">
              {activeMap.name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpinning360((s) => !s)}
              className={cn(
                "neo-btn min-h-[34px] px-2.5 py-1 text-xs",
                spinning360 ? "bg-accent text-zinc-950" : "bg-white text-zinc-950 hover:bg-amber-100",
              )}
            >
              {spinning360 ? "⏹ Dừng xoay" : "🔄 Xoay 360°"}
            </button>
            <button
              type="button"
              onClick={onTogglePreviewBgm}
              title={`Nhạc nền ${activeMap.level}: ${activeTrack.title} (${activeTrack.mood})`}
              aria-label={`Nghe thử nhạc nền ${activeMap.level}`}
              className={cn(
                "neo-btn min-h-[34px] px-2.5 py-1 text-xs sm:px-3",
                previewingBgm ? "bg-ink text-card" : "bg-white text-zinc-950 hover:bg-amber-100",
              )}
            >
              {previewingBgm ? (
                <>
                  <span className="bgm-eq" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="hidden sm:inline">Dừng · {activeTrack.title}</span>
                </>
              ) : (
                <>
                  <span>🎵</span>
                  <span className="hidden sm:inline">Nghe thử nhạc {activeMap.level}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="relative aspect-[16/9] max-h-[380px] w-full overflow-hidden bg-emerald-950">
          <BattleSceneStacked
            level={level}
            playerHeroId={hero.id}
            opponentHeroId={opponent.id}
            playerAttackStyle={hero.attackStyle}
            opponentAttackStyle={opponent.attackStyle}
            playerState={previewState}
            opponentState={oppPreviewState}
            playerDashingIn={previewDash}
            opponentDashingIn={false}
            activeVfx={previewVfx}
            orbitTurn={orbitTurn}
            className="absolute inset-0 h-full w-full"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink bg-zinc-950 px-3.5 py-2.5 text-white sm:px-4">
          <p className="text-xs font-semibold leading-snug sm:text-sm">
            <strong className="text-amber-300">{hero.name}</strong> vs{" "}
            <strong className="text-rose-300">{opponent.name}</strong>
            <span className="hidden sm:inline"> · Nhấn chọn nhân vật bên dưới để xem thử chiêu 3D!</span>
          </p>
          <Button variant="bad" size="md" onClick={onStart} className="min-h-[42px] shrink-0">
            ⚔️ Vào đấu ngay
          </Button>
        </div>
      </Card>

      {/* 1. Chọn bản đồ 3D theo cấp độ */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">1. Chọn bản đồ đấu trường 3D (A1–B2)</h2>
          <Badge className="bg-accent">
            {activeMap.level} · Đối thủ: {opponent.name} ({activeMap.bossHp} HP)
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LEVEL_IDS.map((lvl) => {
            const map = BATTLE_MAPS[lvl];
            const track = MAP_BGM_TRACKS[lvl];
            const selected = lvl === level;
            const themeBg: Record<CefrLevel, string> = {
              A1: "from-[#6ECAC0] via-[#3F8E5C] to-[#DFD3A6]",
              A2: "from-[#38BDF8] via-[#0EA5B7] to-[#EFE6CE]",
              B1: "from-[#282857] via-[#6B4C8A] to-[#E69D5C]",
              B2: "from-[#19173E] via-[#52256E] to-[#F5A45B]",
            };
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={cn(
                  "neo-surface group overflow-hidden rounded-2xl border-2 border-ink text-left active:translate-x-[1px] active:translate-y-[1px] active:shadow-neo-sm",
                  selected
                    ? "-translate-y-1 ring-4 ring-accent shadow-neo-lg"
                    : "bg-card shadow-neo-sm hover:-translate-x-[1px] hover:-translate-y-1 hover:shadow-neo-lg",
                )}
              >
                <div className={cn("relative h-16 w-full bg-gradient-to-br border-b-2 border-ink", themeBg[lvl])}>
                  <span className="absolute left-2 top-2 rounded-lg border-2 border-ink bg-accent px-2 py-0.5 text-xs font-bold text-zinc-950">
                    {map.level}
                  </span>
                  {selected ? (
                    <span className="motion-pop absolute right-2 top-2 rounded-lg border-2 border-ink bg-good px-2 py-0.5 text-[11px] font-bold text-white">
                      Đang xem 3D
                    </span>
                  ) : null}
                </div>
                <div className="p-3">
                  <p className="font-display text-base font-bold">{map.name}</p>
                  <p className="text-xs text-muted">{map.subtitle}</p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-ink/25 bg-paper px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                    {selected && previewingBgm ? (
                      <span className="bgm-eq text-brand" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : (
                      <span>🎵</span>
                    )}
                    <span className="truncate">{track.title}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 2. Chọn nhân vật (nhấn để xem tung chiêu 3D trực tiếp ở khung trên) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">2. Chọn nhân vật 3D (nhấn để thử chiêu thức 3D)</h2>
          <span className="text-xs text-muted">
            Mọi tướng gây đồng đều {ARENA_FLAT_DAMAGE} sát thương · Không bạo kích · Đáp đúng trước được tấn công
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BATTLE_HEROES.map((item) => {
            const selected = item.id === hero.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerPreview(item)}
                className={cn(
                  "neo-surface group flex flex-col justify-between rounded-2xl border-2 border-ink p-3 text-left active:translate-x-[1px] active:translate-y-[1px] active:shadow-neo-sm",
                  selected
                    ? `${item.accentClass} -translate-y-1 text-zinc-950 shadow-neo-lg`
                    : "bg-card text-ink shadow-neo-sm hover:-translate-x-[1px] hover:-translate-y-1 hover:bg-paper hover:shadow-neo-lg",
                )}
              >
                <div>
                  <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-xl border-2 border-ink/20 bg-paper">
                    <img
                      src={`/sprites/stacked/portraits/${item.id}.png`}
                      alt={item.name}
                      width={112}
                      height={112}
                      style={{ imageRendering: "pixelated" }}
                      className="h-24 w-24 object-contain transition-transform duration-200 group-hover:scale-110"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <p className="font-display text-lg font-bold">{item.name}</p>
                    {selected ? (
                      <span className="rounded-full border border-ink bg-ink px-2 py-0.5 text-[10px] font-bold text-white">
                        ĐÃ CHỌN
                      </span>
                    ) : null}
                  </div>
                  <p className={cn("text-xs", selected ? "text-zinc-800" : "text-muted")}>{item.title}</p>
                </div>

                <div className="mt-3 rounded-xl border-2 border-ink/20 bg-white/90 p-2.5 text-zinc-950">
                  <p className="text-xs font-bold">✨ {item.skillName}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-700">{item.skillDesc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/15 pt-4">
          <div className="text-sm text-muted">
            Trận đấu: <strong className="text-ink">{hero.name}</strong> vs{" "}
            <strong className="text-ink">{opponent.name}</strong> tại{" "}
            <strong className="text-ink">{activeMap.name}</strong> ({totalRounds} câu · {roundSeconds}s/câu · Đúng
            trước đánh <strong className="text-ink">{ARENA_FLAT_DAMAGE} HP</strong> · Thắng{" "}
            <strong className="text-good">+15 XP</strong>)
          </div>
          <Button variant="bad" size="lg" onClick={onStart}>
            ⚔️ Vào đấu ngay
          </Button>
        </div>
      </Card>
    </div>
  );
}
