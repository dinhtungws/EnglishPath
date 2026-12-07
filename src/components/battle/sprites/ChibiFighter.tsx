"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import type { FighterState, HeroId } from "../types";
import { FighterDefs, HeroCape, HeroHead, HeroLeg, HeroTorso, HeroWeaponArm } from "./hero-parts";

interface ChibiFighterProps {
  heroId: HeroId;
  state?: FighterState;
  facing?: "right" | "left";
  className?: string;
}

/**
 * Nhân vật 2D Chibi có hệ xương độc lập (đầu, thân, áo choàng, 2 chân, tay vũ khí)
 * và đổ bóng cel-shading mềm 3/4.
 * Điểm chân (baseline) luôn nằm cố định tại y = 98.5 / 106 để bám khít mặt đất.
 */
export function ChibiFighter({
  heroId,
  state = "idle",
  facing = "right",
  className = "h-28 w-28",
}: ChibiFighterProps) {
  const rawId = useId();
  const uid = `f${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;

  const isIdle = state === "idle";
  const isDash = state === "dash";
  const isAttack = state === "attack";
  const isHurt = state === "hurt";
  const isKo = state === "ko";
  const isVictory = state === "victory";

  const weaponAnim = isAttack
    ? heroId === "mage"
      ? "chibi-cast-staff"
      : heroId === "assassin"
        ? "chibi-swing-swift"
        : "chibi-swing-heavy"
    : isIdle
      ? "chibi-arm-idle"
      : "";

  const bodyAnim = isKo
    ? "chibi-ko"
    : isHurt
      ? "chibi-hurt"
      : isAttack
        ? "chibi-body-attack"
        : isVictory
          ? "chibi-victory"
          : isIdle
            ? "chibi-breathe"
            : "";

  return (
    <svg
      viewBox="0 0 120 106"
      className={cn("overflow-visible select-none", className)}
      aria-label={heroId}
    >
      <FighterDefs uid={uid} />

      <g transform={facing === "left" ? "translate(120, 0) scale(-1, 1)" : undefined}>
        {/* Bóng tiếp xúc mặt đất (nằm đúng dưới đế ủng y = 98.5) */}
        <ellipse
          cx={isKo ? 46 : 60}
          cy="98.5"
          rx={isKo ? 36 : isVictory ? 17 : 23}
          ry="5.5"
          fill="#1C1917"
          opacity="0.32"
        />

        {/* Dư ảnh mờ khi lao tới */}
        {isDash ? (
          <g opacity="0.28" transform="translate(-18, 1) skewX(-12)">
            <HeroCape heroId={heroId} uid={uid} />
            <HeroTorso heroId={heroId} uid={uid} />
          </g>
        ) : null}

        {/* Khối toàn thân có khớp xương */}
        <g
          className={bodyAnim}
          transform={isDash ? "rotate(14 60 94) translate(4 -1)" : undefined}
        >
          {/* Áo choàng bay phía sau */}
          <g className={isDash ? "chibi-cape-dash" : isIdle ? "chibi-cape-idle" : undefined}>
            <HeroCape heroId={heroId} uid={uid} />
          </g>

          {/* Chân sau */}
          <g className={isDash ? "chibi-leg-run-a" : undefined}>
            <HeroLeg heroId={heroId} x={48} dark />
          </g>

          {/* Chân trước */}
          <g className={isDash ? "chibi-leg-run-b" : undefined}>
            <HeroLeg heroId={heroId} x={60} />
          </g>

          {/* Thân giáp / áo */}
          <HeroTorso heroId={heroId} uid={uid} />

          {/* Đầu chibi */}
          <g className={isIdle ? "chibi-head-bob" : undefined}>
            <HeroHead heroId={heroId} isKo={isKo} uid={uid} />
          </g>

          {/* Tay cầm vũ khí */}
          <g className={weaponAnim}>
            <HeroWeaponArm heroId={heroId} uid={uid} />
          </g>
        </g>

        {/* Bụi trắng tròn khi bật chạy (dash) */}
        {isDash ? (
          <g className="vfx-dust">
            <circle cx="24" cy="93" r="10" fill="#FAF6EE" opacity="0.9" />
            <circle cx="13" cy="96" r="6.5" fill="#FFFFFF" opacity="0.8" />
            <circle cx="34" cy="97" r="5.5" fill="#FAF6EE" opacity="0.75" />
          </g>
        ) : null}

        {/* Sỏi đá văng khi bị K.O. */}
        {isKo ? (
          <g fill="#78716C" stroke="#231F20" strokeWidth="1.2">
            <polygon points="10,96 15,92 18,97" />
            <circle cx="84" cy="96" r="3" />
            <polygon points="28,101 34,97 37,102" />
            <polygon points="69,101 75,97 78,102" />
          </g>
        ) : null}
      </g>
    </svg>
  );
}
