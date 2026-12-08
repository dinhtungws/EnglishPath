"use client";

import gsap from "gsap";
import { useEffect, useRef, type ReactNode } from "react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";
import { BattleSceneStacked } from "./stacked/BattleSceneStacked";
import type { ActiveTurnFx, BattleHero, BattleMapConfig, FighterState } from "./types";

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
 * Sân khấu đấu trường 16:9 dùng WebGL 3D Toon-Shading (Three.js + GSAP):
 * - Cả bản đồ, 2 nhân vật chibi 3D khớp xương, skill VFX 3D, cánh hoa & confetti chạy đồng bộ 60fps.
 * - Lớp HUD gọn sắc nét bám sát video: thẻ câu hỏi màu kem ở dải cỏ dưới cùng (lg+) và 2 thanh HP cam-đỏ kẹp đồng hồ.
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
  const flashRef = useRef<HTMLDivElement | null>(null);

  const playerPct = Math.max(0, Math.min(100, (playerHp / maxPlayerHp) * 100));
  const botPct = Math.max(0, Math.min(100, (botHp / maxBotHp) * 100));

  // Chớp sáng cực ngắn trên mặt kính khi tung đòn mạnh / bạo kích
  useEffect(() => {
    if (!activeVfx || !flashRef.current) return;
    gsap.fromTo(
      flashRef.current,
      { opacity: activeVfx.isCrit ? 0.24 : 0.1 },
      { opacity: 0, duration: activeVfx.isCrit ? 0.18 : 0.12, ease: "power2.out" },
    );
  }, [activeVfx]);

  return (
    <div className="neo-card overflow-hidden p-0 select-none">
      {/* Thanh HUD phía trên tách riêng khỏi sân 3D -> KHÔNG bao giờ che nhân vật hay bản đồ trên điện thoại */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-[#FAF6EE] px-2.5 py-2 text-zinc-950 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="shrink-0 rounded-md border-2 border-ink bg-accent px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm">
            {map.level}
          </span>
          <span className="max-w-[165px] truncate rounded-md border-2 border-ink bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-950 shadow-neo-sm sm:max-w-none sm:px-2.5">
            {map.name}
          </span>
          <span
            title="Rời tab/cửa sổ bị chấm sai câu hiện tại; quá 3 lần tự động xử thua"
            className={cn(
              "shrink-0 whitespace-nowrap rounded-md border-2 border-ink px-2 py-0.5 text-[11px] font-bold shadow-neo-sm",
              tabWarnings > 0 ? "bg-rose-500 text-white" : "bg-white text-zinc-900",
            )}
          >
            🛡️ <span className="hidden sm:inline">Rời tab: </span>
            {tabWarnings}/{maxTabWarnings}
          </span>
        </div>
        <div className="shrink-0">{topControls}</div>
      </div>

      {/* Khung sân đấu 16:9 WebGL 3D Toon-Shading (thoáng 100%, không bị nút che) */}
      <div
        className={cn(
          "relative aspect-[16/9] w-full overflow-hidden bg-emerald-950",
          shaking && !activeVfx && "anim-arena-shake",
        )}
      >
        <BattleSceneStacked
          level={map.level}
          playerHeroId={playerHero.id}
          opponentHeroId={opponentHero.id}
          playerAttackStyle={playerHero.attackStyle}
          opponentAttackStyle={opponentHero.attackStyle}
          playerState={playerState}
          opponentState={opponentState}
          playerDashingIn={playerDashingIn}
          opponentDashingIn={opponentDashingIn}
          activeVfx={activeVfx}
          className="absolute inset-0 h-full w-full"
        />

        {/* Chớp sáng va chạm ngắn */}
        <div
          ref={flashRef}
          className="pointer-events-none absolute inset-0 z-20 bg-white opacity-0"
          aria-hidden="true"
        />

        {/* Banner cảnh báo gian lận khi chuyển tab */}
        {cheatBanner ? (
          <div className="anim-battle-pop relative z-30 mx-auto mt-2 max-w-md px-3">
            <div className="rounded-lg border-2 border-ink bg-rose-600 px-3 py-1.5 text-center text-xs font-bold text-white shadow-neo-sm">
              {cheatBanner}
            </div>
          </div>
        ) : null}

        {/* Huy hiệu Combo bên mép trái (y hệt nhãn vàng bên trái trong video) */}
        {combo >= 2 ? (
          <div
            key={`combo-${combo}`}
            className="anim-battle-pop absolute left-3 top-[38%] z-30 rounded-full border-2 border-ink bg-amber-300 px-3 py-0.5 font-display text-xs font-bold text-zinc-950 shadow-neo-sm sm:text-sm"
          >
            🔥 {combo} COMBO!
          </div>
        ) : null}

        {/* === LỚP CHỮ NỔI (sát thương đồng đều / K.O.) luôn nằm TRÊN cùng (z-30) === */}
        {activeVfx?.attacker === "player" ? (
          <span
            key={`dmg-b-${activeVfx.seq}`}
            style={{ left: "61%", bottom: "64%" }}
            className="anim-battle-float pointer-events-none absolute z-30 whitespace-nowrap rounded-md border-2 border-ink bg-white px-2 py-0.5 font-display text-sm font-bold text-rose-600 shadow-neo-sm"
          >
            -{activeVfx.damage}
          </span>
        ) : null}
        {activeVfx?.attacker === "bot" ? (
          <span
            key={`dmg-p-${activeVfx.seq}`}
            style={{ left: "39%", bottom: "64%" }}
            className="anim-battle-float pointer-events-none absolute z-30 whitespace-nowrap rounded-md border-2 border-ink bg-rose-500 px-2 py-0.5 font-display text-sm font-bold text-white shadow-neo-sm"
          >
            -{activeVfx.damage}
          </span>
        ) : null}

        {/* Nhãn K.O. / HẠ GỤC! nổi đậm hồng-đỏ viền trắng giống chữ 击倒! trong video */}
        {playerState === "ko" ? (
          <span
            style={{ left: "50%", bottom: "50%" }}
            className="anim-battle-pop pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap font-display text-3xl font-bold tracking-wide text-rose-500 [text-shadow:_-2px_-2px_0_#fff,_2px_-2px_0_#fff,_-2px_2px_0_#fff,_2px_2px_0_#fff,_0_4px_0_#18181B] sm:text-4xl"
          >
            K.O.!
          </span>
        ) : null}
        {opponentState === "ko" ? (
          <span
            style={{ left: "50%", bottom: "50%" }}
            className="anim-battle-pop pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap font-display text-3xl font-bold tracking-wide text-rose-500 [text-shadow:_-2px_-2px_0_#fff,_2px_-2px_0_#fff,_-2px_2px_0_#fff,_2px_2px_0_#fff,_0_4px_0_#18181B] sm:text-4xl"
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

        {/* Thẻ câu hỏi nổi gọn ở dải cỏ dưới cùng trên màn hình rộng (lg+) — KHÔNG chạm vào nhân vật! */}
        {quizOverlay ? (
          <div className="absolute inset-x-0 bottom-[38px] z-30 hidden justify-center px-4 lg:flex">
            <div className="w-full max-w-[490px]">{quizOverlay}</div>
          </div>
        ) : null}

        {/* Thanh máu đối kháng mảnh sát mép dưới + đồng hồ trung tâm (có vệt đỏ rút chậm) */}
        <div className="absolute inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-zinc-950/90 px-2.5 py-1.5 text-white">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center gap-1.5">
              {playerAvatar !== undefined ? (
                <UserAvatar
                  name={playerLabel ?? "Bạn"}
                  image={playerAvatar}
                  size="xs"
                  className="hidden h-5 w-5 border border-white/60 sm:inline-flex"
                />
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
                <UserAvatar
                  name={opponentLabel ?? "Đối thủ"}
                  image={opponentAvatar}
                  size="xs"
                  className="hidden h-5 w-5 border border-white/60 sm:inline-flex"
                />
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
