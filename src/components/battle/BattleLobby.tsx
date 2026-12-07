"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LEVEL_IDS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CefrLevel } from "@/types/content";
import { BATTLE_HEROES, BATTLE_MAPS, pickOpponentHero } from "./battle-data";
import { AnimatedMapBg } from "./maps/AnimatedMapBg";
import { ChibiFighter } from "./sprites/ChibiFighter";
import type { BattleHero, HeroId } from "./types";
import { SkillVfxLayer } from "./vfx/SkillVfxLayer";

interface BattleLobbyProps {
  level: CefrLevel;
  hero: BattleHero;
  totalRounds: number;
  roundSeconds: number;
  onSelectLevel: (level: CefrLevel) => void;
  onSelectHero: (hero: BattleHero) => void;
  onStart: () => void;
}

export function BattleLobby({
  level,
  hero,
  totalRounds,
  roundSeconds,
  onSelectLevel,
  onSelectHero,
  onStart,
}: BattleLobbyProps) {
  const [previewSkill, setPreviewSkill] = useState<{ heroId: HeroId; seq: number } | null>(null);
  const activeMap = BATTLE_MAPS[level];
  const opponent = pickOpponentHero(level, hero.id);

  function triggerPreview(target: BattleHero) {
    onSelectHero(target);
    const seq = Date.now();
    setPreviewSkill({ heroId: target.id, seq });
    setTimeout(() => {
      setPreviewSkill((cur) => (cur?.seq === seq ? null : cur));
    }, 680);
  }

  return (
    <div className="space-y-6">
      {/* 1. Chọn bản đồ động theo cấp độ */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">1. Chọn bản đồ đấu trường (A1–B2)</h2>
          <Badge className="bg-accent">
            {activeMap.level} · Đối thủ: {opponent.name} ({activeMap.bossHp} HP)
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LEVEL_IDS.map((lvl) => {
            const map = BATTLE_MAPS[lvl];
            const selected = lvl === level;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={cn(
                  "neo-surface group overflow-hidden rounded-2xl border-2 border-ink text-left transition",
                  selected
                    ? "ring-4 ring-accent shadow-neo-lg -translate-y-0.5"
                    : "bg-card shadow-neo-sm hover:-translate-y-0.5",
                )}
              >
                <div className="relative h-28 w-full overflow-hidden border-b-2 border-ink bg-zinc-900">
                  <AnimatedMapBg level={lvl} className="h-full w-full" />
                  <span className="absolute left-2 top-2 rounded-lg border-2 border-ink bg-accent px-2 py-0.5 text-xs font-bold text-zinc-950">
                    {map.level}
                  </span>
                  {selected ? (
                    <span className="absolute right-2 top-2 rounded-lg border-2 border-ink bg-good px-2 py-0.5 text-[11px] font-bold text-white">
                      Đã chọn
                    </span>
                  ) : null}
                </div>
                <div className="p-3">
                  <p className="font-display text-base font-bold">{map.name}</p>
                  <p className="text-xs text-muted">{map.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 2. Chọn nhân vật (hoạt ảnh sống + xem trước chiêu thức khi nhấn) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">2. Chọn nhân vật (nhấn để xem hoạt ảnh chiêu thức)</h2>
          <span className="text-xs text-muted">Mỗi nhân vật có hoạt ảnh đánh & hiệu ứng skill riêng</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BATTLE_HEROES.map((item) => {
            const selected = item.id === hero.id;
            const previewing = previewSkill?.heroId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerPreview(item)}
                className={cn(
                  "neo-surface flex flex-col justify-between rounded-2xl border-2 border-ink p-3 text-left transition",
                  selected
                    ? `${item.accentClass} text-zinc-950 shadow-neo-lg -translate-y-0.5`
                    : "bg-card text-ink shadow-neo-sm hover:-translate-y-0.5 hover:bg-paper",
                )}
              >
                <div>
                  <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-xl border-2 border-ink/20 bg-paper">
                    <ChibiFighter
                      heroId={item.id}
                      state={previewing ? "attack" : "idle"}
                      facing="right"
                      className="h-28 w-28"
                    />
                    {previewing ? (
                      <div key={previewSkill.seq} className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <SkillVfxLayer heroId={item.id} direction="right" isCrit={false} />
                      </div>
                    ) : null}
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
            <strong className="text-ink">{activeMap.name}</strong> ({totalRounds} câu · {roundSeconds}s/câu · Thắng{" "}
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
