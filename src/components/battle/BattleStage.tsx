"use client";

import type { ReactNode } from "react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";
import { AnimatedMapBg } from "./maps/AnimatedMapBg";
import { ChibiFighter } from "./sprites/ChibiFighter";
import type { ActiveTurnFx, BattleHero, BattleMapConfig, FighterState } from "./types";
import { SkillVfxLayer } from "./vfx/SkillVfxLayer";

interface BattleStageProps {
  map: BattleMapConfig;
  playerHero: BattleHero;
  opponentHero: BattleHero;
  playerLabel?: string;
  playerAvatar?: string | null;
  opponentLabel?: string;
  opponentAvatar?: string | null;
  playerState: FighterState;
  opponentState: FighterState;
  playerDashingIn: boolean;
  opponentDashingIn: boolean;
  playerHp: number;
  maxPlayerHp: number;
  botHp: number;
  maxBotHp: number;
  elapsedSeconds: number;
  combo: number;
  tabWarnings?: number;
  maxTabWarnings?: number;
  cheatBanner?: string | null;
  countdown: number | null;
  activeVfx: ActiveTurnFx | null;
  shaking: boolean;
  topControls?: ReactNode;
  quizOverlay?: ReactNode;
}

function formatClock(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toFixed(1).padStart(4, "0")}`;
}

/**
 * Sân khấu 2.5D tỷ lệ 16:9 cố định (khớp 1:1 với viewBox 1280×720 của 4 bản đồ).
 * - Bãi giao chiến trên cả 4 map nằm ở y = 314..456 (43.6%..63.3% từ trên xuống).
 * - Đế ủng & bóng của hai nhân vật được KHÓA CỐ ĐỊNH tại y = 382 (bottom: 45.5% của khung 16:9)
 *   → luôn đứng vững giữa mặt đất ở mọi kích thước màn hình, không bao giờ lơ lửng.
 * - Trên màn hình rộng (lg+), thẻ câu hỏi gọn nằm ở dải cỏ dưới cùng (bottom: 42px, dưới y = 456)
 *   nên KHÔNG BAO GIỜ che nhân vật hay bãi cát. Trên màn hình nhỏ, thẻ nằm ngay bên dưới sân đấu.
 */
export function BattleStage({
  map,
  playerHero,
  opponentHero,
  playerLabel,
  playerAvatar,
  opponentLabel,
  opponentAvatar,
  playerState,
  opponentState,
  playerDashingIn,
  opponentDashingIn,
  playerHp,
  maxPlayerHp,
  botHp,
  maxBotHp,
  elapsedSeconds,
  combo,
  tabWarnings = 0,
  maxTabWarnings = 3,
  cheatBanner,
  countdown,
  activeVfx,
  shaking,
  topControls,
  quizOverlay,
}: BattleStageProps) {
  const playerPct = Math.max(0, Math.min(100, (playerHp / maxPlayerHp) * 100));
  const botPct = Math.max(0, Math.min(100, (botHp / maxBotHp) * 100));

  // Vị trí đứng trên bãi cát trung tâm (giống 2 đấu sĩ trong video mẫu: ~41% và ~59%)
  const playerLeft = playerDashingIn
    ? playerHero.attackStyle === "melee"
      ? "53%"
      : "43%"
    : "39%";
  const opponentLeft = opponentDashingIn
    ? opponentHero.attackStyle === "melee"
      ? "47%"
      : "57%"
    : "61%";

  return (
    <div className={cn("neo-card overflow-hidden p-0 select-none", shaking && "anim-arena-shake")}>
      {/* Khung bản đồ 16:9 dùng chung hệ tọa độ tuyệt đối với nhân vật & VFX */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-emerald-950">
        <AnimatedMapBg level={map.level} className="absolute inset-0 h-full w-full" />

        {/* Điều khiển góc trên */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-3 pt-2.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border-2 border-ink bg-accent px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm">
              {map.level}
            </span>
            <span className="rounded-md border-2 border-ink bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm">
              {map.name}
            </span>
            <span
              title="Rời tab/cửa sổ bị chấm sai câu hiện tại; quá 3 lần tự động xử thua"
              className={cn(
                "rounded-md border-2 border-ink px-2 py-0.5 text-[11px] font-bold shadow-neo-sm",
                tabWarnings > 0 ? "bg-rose-500 text-white" : "bg-white/90 text-zinc-900",
              )}
            >
              🛡️ Rời tab: {tabWarnings}/{maxTabWarnings}
            </span>
          </div>
          {topControls}
        </div>

        {/* Banner cảnh báo gian lận khi chuyển tab */}
        {cheatBanner ? (
          <div className="anim-battle-pop relative z-30 mx-auto mt-2 max-w-md px-3">
            <div className="rounded-lg border-2 border-ink bg-rose-600 px-3 py-1.5 text-center text-xs font-bold text-white shadow-neo-sm">
              {cheatBanner}
            </div>
          </div>
        ) : null}

        {/* Huy hiệu Combo bên mép trái (y hệt vị trí 2连击! trong video) */}
        {combo >= 2 ? (
          <div
            key={`combo-${combo}`}
            className="anim-battle-pop absolute left-3 top-[40%] z-20 rounded-full border-2 border-ink bg-amber-300 px-3 py-0.5 font-display text-xs font-bold text-zinc-950 shadow-neo-sm sm:text-sm"
          >
            🔥 {combo} COMBO!
          </div>
        ) : null}

        {/* === NGƯỜI CHƠI (chân khóa cứng tại y = 382 trên bãi cát) === */}
        <div
          style={{ left: playerLeft, bottom: "45.5%" }}
          className="pointer-events-none absolute z-10 h-[20%] aspect-[120/106] -translate-x-1/2 transition-[left] duration-200 ease-out"
        >
          <ChibiFighter heroId={playerHero.id} state={playerState} facing="right" className="h-full w-full" />
        </div>

        {/* === ĐỐI THỦ (chân khóa cứng tại y = 382 trên bãi cát) === */}
        <div
          style={{ left: opponentLeft, bottom: "45.5%" }}
          className="pointer-events-none absolute z-10 h-[20%] aspect-[120/106] -translate-x-1/2 transition-[left] duration-200 ease-out"
        >
          <ChibiFighter heroId={opponentHero.id} state={opponentState} facing="left" className="h-full w-full" />
        </div>

        {/* === HIỆU ỨNG SKILL HOẠT ẢNH (trùm ngay vị trí giao tranh trên bãi cát) === */}
        {activeVfx ? (
          <div
            key={`vfx-${activeVfx.seq}`}
            style={{
              left: activeVfx.attacker === "player" ? "55%" : "45%",
              bottom: "43%",
            }}
            className="pointer-events-none absolute z-20 h-[39%] aspect-[280/220] -translate-x-1/2"
          >
            <SkillVfxLayer
              heroId={activeVfx.heroId}
              direction={activeVfx.attacker === "player" ? "right" : "left"}
              isCrit={activeVfx.isCrit}
              className="h-full w-full"
            />
          </div>
        ) : null}

        {/* === LỚP CHỮ NỔI (sát thương / hồi máu / K.O.) luôn nằm TRÊN cùng (z-30), không bị vệt chém che === */}
        {activeVfx?.attacker === "player" ? (
          <span
            key={`dmg-b-${activeVfx.seq}`}
            style={{ left: opponentLeft, bottom: "67%" }}
            className={cn(
              "anim-battle-float pointer-events-none absolute z-30 whitespace-nowrap rounded-md border-2 border-ink px-2 py-0.5 font-display font-bold shadow-neo-sm",
              activeVfx.isCrit ? "bg-amber-300 text-base text-zinc-950" : "bg-white text-sm text-rose-600",
            )}
          >
            {activeVfx.isCrit ? `CRIT -${activeVfx.damage}!` : `-${activeVfx.damage}`}
          </span>
        ) : null}
        {activeVfx?.attacker === "player" && activeVfx.heal > 0 ? (
          <span
            key={`heal-p-${activeVfx.seq}`}
            style={{ left: playerLeft, bottom: "67%" }}
            className="anim-battle-float pointer-events-none absolute z-30 whitespace-nowrap rounded-md border-2 border-ink bg-emerald-400 px-2 py-0.5 font-display text-xs font-bold text-zinc-950 shadow-neo-sm"
          >
            +{activeVfx.heal} HP
          </span>
        ) : null}
        {activeVfx?.attacker === "bot" ? (
          <span
            key={`dmg-p-${activeVfx.seq}`}
            style={{ left: playerLeft, bottom: "67%" }}
            className="anim-battle-float pointer-events-none absolute z-30 whitespace-nowrap rounded-md border-2 border-ink bg-rose-500 px-2 py-0.5 font-display text-sm font-bold text-white shadow-neo-sm"
          >
            -{activeVfx.damage}
          </span>
        ) : null}
        {playerState === "ko" ? (
          <span
            style={{ left: playerLeft, bottom: "66%" }}
            className="anim-battle-pop pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-ink bg-rose-500 px-2.5 py-0.5 font-display text-base font-bold text-white shadow-neo-sm"
          >
            K.O.!
          </span>
        ) : null}
        {opponentState === "ko" ? (
          <span
            style={{ left: opponentLeft, bottom: "66%" }}
            className="anim-battle-pop pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-ink bg-rose-500 px-2.5 py-0.5 font-display text-base font-bold text-white shadow-neo-sm"
          >
            HẠ GỤC!
          </span>
        ) : null}

        {/* Đếm ngược đầu trận đặt ngay giữa bãi cát giữa 2 nhân vật (y hệt số 1 vàng trong video!) */}
        {countdown !== null ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-[46%] z-30 flex flex-col items-center gap-2">
            <span
              key={countdown}
              className="anim-battle-pop font-display text-5xl font-bold text-amber-300 drop-shadow-[0_3px_0_#18181B] sm:text-6xl"
            >
              {countdown > 0 ? countdown : "CHIẾN!"}
            </span>
          </div>
        ) : null}
        {countdown !== null ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-12 z-30 flex justify-center">
            <span className="rounded-md border-2 border-ink bg-[#FAF6EE]/95 px-3 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm">
              Chuẩn bị...
            </span>
          </div>
        ) : null}

        {/* Thẻ câu hỏi nổi gọn ở dải cỏ dưới cùng trên màn hình rộng (lg+) — KHÔNG chạm vào bãi cát! */}
        {quizOverlay ? (
          <div className="absolute inset-x-0 bottom-[38px] z-20 hidden justify-center px-4 lg:flex">
            <div className="w-full max-w-[490px]">{quizOverlay}</div>
          </div>
        ) : null}

        {/* Thanh máu đối kháng mảnh sát mép dưới + đồng hồ trung tâm (có vệt đỏ rút chậm) */}
        <div className="absolute inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-zinc-950/90 px-2.5 py-1.5 text-white">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center gap-1.5">
              {playerAvatar !== undefined ? (
                <UserAvatar name={playerLabel ?? "Bạn"} image={playerAvatar} size="xs" className="hidden h-5 w-5 border border-white/60 sm:inline-flex" />
              ) : null}
              <span className="hidden max-w-[130px] truncate text-[11px] font-bold sm:inline">
                {playerLabel ?? `Bạn · ${playerHero.name}`}
              </span>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full border border-zinc-950 bg-zinc-800">
                <div
                  className="absolute inset-y-0 left-0 bg-rose-500 transition-all duration-700 ease-out"
                  style={{ width: `${playerPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-200"
                  style={{ width: `${playerPct}%` }}
                />
              </div>
              <span className="w-8 text-right font-mono text-[10px] font-bold text-amber-300">
                {playerHp}
              </span>
            </div>

            <div className="rounded-full border border-amber-300/80 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
              {formatClock(elapsedSeconds)}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-8 font-mono text-[10px] font-bold text-amber-300">{botHp}</span>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full border border-zinc-950 bg-zinc-800">
                <div
                  className="absolute inset-y-0 right-0 bg-rose-500 transition-all duration-700 ease-out"
                  style={{ width: `${botPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-amber-500 to-amber-300 transition-all duration-200"
                  style={{ width: `${botPct}%` }}
                />
              </div>
              <span className="hidden max-w-[130px] truncate text-[11px] font-bold sm:inline">
                {opponentLabel ?? `Máy · ${opponentHero.name}`}
              </span>
              {opponentAvatar !== undefined ? (
                <UserAvatar name={opponentLabel ?? "Đối thủ"} image={opponentAvatar} size="xs" className="hidden h-5 w-5 border border-white/60 sm:inline-flex" />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Trên màn hình nhỏ / tablet (< lg): đặt thẻ câu hỏi gọn ngay DƯỚI sân đấu, tuyệt đối không che nhân vật */}
      {quizOverlay ? (
        <div className="border-t-2 border-ink bg-paper p-3 lg:hidden">{quizOverlay}</div>
      ) : null}
    </div>
  );
}
