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
 * Nhân vật 2D Chibi hệ xương độc lập (đầu, thân, áo choàng, 2 chân, tay vũ khí).
 * - Baseline chân khóa cứng tại y = 98.5 / 106 để bám sát bãi cát trên mọi màn hình.
 * - Khi K.O.: ngã ngửa nằm bẹp hẳn trên mặt đất với 2 chân hơi co lên giống frame step_400_media_0 trong video!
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
        {/* Bóng tiếp xúc mặt đất (nằm đúng dưới đế ủng y = 98.5, kéo dài khi nằm bẹp K.O.) */}
        <ellipse
          cx={isKo ? 48 : 60}
          cy="98.5"
          rx={isKo ? 44 : isVictory ? 18 : 24}
          ry={isKo ? 6.5 : 5.5}
          fill="#1C1917"
          opacity={isKo ? 0.36 : 0.32}
        />

        {/* Dư ảnh mờ khi lao tới (nhất là Sát thủ lao thấp tốc độ cao) */}
        {isDash ? (
          <g opacity={heroId === "assassin" ? 0.38 : 0.28} transform="translate(-20, 2) skewX(-14)">
            <HeroCape heroId={heroId} uid={uid} />
            <HeroTorso heroId={heroId} uid={uid} />
          </g>
        ) : null}

        {/* Khối toàn thân có khớp xương */}
        <g
          className={bodyAnim}
          transform={
            isDash
              ? heroId === "assassin"
                ? "rotate(22 60 94) translate(6 1)"
                : "rotate(14 60 94) translate(4 -1)"
              : undefined
          }
        >
          {/* Áo choàng bay phía sau */}
          <g className={isDash ? "chibi-cape-dash" : isIdle ? "chibi-cape-idle" : undefined}>
            <HeroCape heroId={heroId} uid={uid} />
          </g>

          {/* Chân sau */}
          <g
            className={isDash ? "chibi-leg-run-a" : undefined}
            transform={isKo ? "rotate(-18 54 86)" : undefined}
          >
            <HeroLeg heroId={heroId} x={48} dark />
          </g>

          {/* Chân trước */}
          <g
            className={isDash ? "chibi-leg-run-b" : undefined}
            transform={isKo ? "rotate(14 65 86)" : undefined}
          >
            <HeroLeg heroId={heroId} x={60} />
          </g>

          {/* Thân giáp / áo */}
          <HeroTorso heroId={heroId} uid={uid} />

          {/* Đầu chibi */}
          <g className={isIdle ? "chibi-head-bob" : undefined}>
            <HeroHead heroId={heroId} isKo={isKo} uid={uid} />
          </g>

          {/* Tay cầm vũ khí */}
          <g
            className={weaponAnim}
            transform={isKo ? "rotate(46 69 74) translate(-4 6)" : undefined}
          >
            <HeroWeaponArm heroId={heroId} uid={uid} />
          </g>
        </g>

        {/* Bụi trắng tròn khi bật chạy (dash) */}
        {isDash ? (
          <g className="vfx-dust">
            <circle cx="22" cy="93" r="11" fill="#FAF6EE" opacity="0.92" />
            <circle cx="11" cy="96" r="7" fill="#FFFFFF" opacity="0.82" />
            <circle cx="34" cy="97" r="6" fill="#FAF6EE" opacity="0.78" />
          </g>
        ) : null}

        {/* Sỏi đá & vòng choáng nhỏ khi bị K.O. nằm bẹp xuống đất */}
        {isKo ? (
          <g>
            <g fill="#78716C" stroke="#231F20" strokeWidth="1.2">
              <polygon points="8,96 14,91 18,97" />
              <circle cx="88" cy="96" r="3" />
              <polygon points="28,101 34,97 38,102" />
              <polygon points="71,101 77,97 80,102" />
            </g>
            <g className="chibi-dizzy" stroke="#FACC15" strokeWidth="1.6" fill="none">
              <ellipse cx="14" cy="70" rx="11" ry="4" opacity="0.85" />
              <circle cx="6" cy="70" r="1.8" fill="#FEF08A" stroke="none" />
              <circle cx="22" cy="69" r="1.5" fill="#FFFFFF" stroke="none" />
            </g>
          </g>
        ) : null}
      </g>
    </svg>
  );
}
