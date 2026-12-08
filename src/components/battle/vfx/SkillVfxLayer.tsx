"use client";

import { useId } from "react";
import type { HeroId } from "../types";

interface SkillVfxLayerProps {
  heroId: HeroId;
  direction: "right" | "left";
  isCrit: boolean;
  className?: string;
}

/**
 * Hiệu ứng chiêu thức thiết kế lại bám sát từng frame HD trong video:
 * - Kỵ sĩ: Vòng chém bán nguyệt trắng-xanh phát sáng cực rộng trùm qua cả 2 nhân vật (step_300_media_0).
 * - Chiến binh rìu: Nhát bổ dọc lửa cam-vàng + cột khói bụi trắng bốc cao + đá văng (step_94_shot_4).
 * - Sát thủ: Song trảm chéo cong sắc lẹm + vệt sáng lục-tím & tia sao 4 cánh dày đặc (step_443_media_0/4).
 * - Pháp sư: Vòng sóng ánh sáng xanh lam-trắng khổng lồ bao trùm + vụ nổ lửa cam-vàng cartoon (step_115_shot_4!).
 */
export function SkillVfxLayer({
  heroId,
  direction,
  isCrit,
  className = "h-full w-full",
}: SkillVfxLayerProps) {
  const raw = useId();
  const uid = `v${raw.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg viewBox="0 0 280 220" className={`pointer-events-none overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="5.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${uid}-soft`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={`${uid}-whiteArc`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="100%" stopColor={isCrit ? "#FDE047" : "#CCFBF1"} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${uid}-mageDome`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#A5F3FC" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-axeArc`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${uid}-sinDark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B0764" stopOpacity="0.2" />
          <stop offset="45%" stopColor="#4C1D95" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#E9D5FF" />
        </linearGradient>
        <linearGradient id={`${uid}-sinGreen`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#14532D" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#34D399" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      <g transform={direction === "left" ? "translate(280, 0) scale(-1, 1)" : undefined}>
        {/* Kỵ sĩ: Vòng chém bán nguyệt trắng rộng trùm cả sân đấu (step_300_media_0) */}
        {heroId === "knight" && (
          <g filter={`url(#${uid}-glow)`} className="vfx-mage-dome">
            <path
              d="M16 196 C0 90 68 8 152 12 C232 16 274 102 246 198
                 C256 116 216 42 150 38 C82 34 26 102 36 196 Z"
              fill="#CCFBF1"
              opacity="0.52"
            />
            <path
              d="M28 194 C14 98 76 20 150 24 C220 28 260 106 236 194
                 C246 122 208 54 148 50 C86 46 38 112 44 194 Z"
              fill={`url(#${uid}-whiteArc)`}
            />
            {isCrit ? (
              <path
                d="M46 182 C40 110 90 44 148 46 C202 48 236 110 220 182
                   C226 124 194 68 148 66 C98 64 56 118 54 182 Z"
                fill="#FDE047"
                opacity="0.88"
              />
            ) : null}
          </g>
        )}

        {/* Chiến binh rìu: Bổ dọc lửa + khói đất bốc cao + đá vụn văng (step_94_shot_4) */}
        {heroId === "axe" && (
          <g className="vfx-axe-cleave">
            <g filter={`url(#${uid}-glow)`}>
              <path
                d="M52 22 C148 10 224 84 228 194 C194 126 138 76 52 22 Z"
                fill={`url(#${uid}-axeArc)`}
              />
              <path
                d="M78 34 C154 30 210 96 216 188 C186 128 140 82 78 34 Z"
                fill="#FFFFFF"
                opacity="0.94"
              />
              <ellipse cx="180" cy="196" rx="78" ry="16" fill="none" stroke="#FEF08A" strokeWidth="5" opacity="0.9" />
              <ellipse cx="180" cy="196" rx="50" ry="9" fill="#F97316" opacity="0.48" />
            </g>
            {/* Đám khói bụi trắng bốc cao từ mặt đất giống frame step_94_shot_4 */}
            <g className="vfx-dust" fill="#F5F5F4" opacity="0.88">
              <circle cx="154" cy="182" r="18" />
              <circle cx="176" cy="166" r="22" />
              <circle cx="198" cy="184" r="16" />
              <circle cx="168" cy="144" r="13" opacity="0.72" />
            </g>
            <g fill="#78716C" stroke="#231F20" strokeWidth="1.4">
              <polygon points="130,184 142,174 148,187" />
              <polygon points="212,182 224,172 230,186" />
              <polygon points="172,162 182,150 190,164" />
              <circle cx="152" cy="154" r="3.6" />
            </g>
          </g>
        )}

        {/* Sát thủ: Song trảm X chớp nhoáng + tia sáng chéo tốc độ */}
        {heroId === "assassin" && (
          <g filter={`url(#${uid}-glow)`} className="vfx-axe-cleave">
            <path
              d="M42 64 C116 50 196 98 242 180 C184 124 120 86 42 64 Z"
              fill={`url(#${uid}-sinDark)`}
            />
            <path
              d="M62 70 C124 62 190 106 230 172 C180 124 126 90 62 70 Z"
              fill="#FFFFFF"
              opacity="0.94"
            />
            <path
              d="M58 180 C116 116 184 74 246 52 C194 102 134 144 58 180 Z"
              fill={`url(#${uid}-sinGreen)`}
            />
            <path
              d="M80 170 C128 120 184 84 232 62 C188 102 140 136 80 170 Z"
              fill="#FFFFFF"
              opacity="0.94"
            />
            {/* Đường tốc độ chém ngang sắc lẹm */}
            <line x1="68" y1="124" x2="226" y2="112" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
            <line x1="92" y1="142" x2="218" y2="136" stroke="#6EE7B7" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          </g>
        )}

        {/* Pháp sư: Vòng sóng ánh sáng xanh-trắng KHỔNG LỒ + vụ nổ lửa cam-vàng cartoon (1:1 step_115_shot_4!) */}
        {heroId === "mage" && (
          <g>
            {/* Vòng vòm ánh sáng xanh lam-trắng khổng lồ bao trùm mục tiêu */}
            <g filter={`url(#${uid}-soft)`} className="vfx-mage-dome">
              <path
                d="M28 198 C8 98 66 16 146 16 C226 16 276 98 244 198
                   C252 120 212 48 146 48 C80 48 36 120 48 198 Z"
                fill={`url(#${uid}-mageDome)`}
                opacity="0.9"
              />
              <path
                d="M36 196 C20 104 74 26 146 26 C218 26 264 104 238 196
                   C244 126 206 58 146 58 C86 58 44 126 52 196 Z"
                fill="#FFFFFF"
                opacity="0.82"
              />
            </g>

            {/* Vụ nổ cầu lửa cartoon cam-đỏ-vàng ngay tại vị trí mục tiêu */}
            <g className="vfx-mage-boom" filter={`url(#${uid}-glow)`}>
              {/* Vòng sóng mặt đất */}
              <ellipse cx="164" cy="192" rx="68" ry="15" fill="#A5F3FC" opacity="0.45" />
              {/* Cụm mây lửa đỏ cam phía ngoài */}
              <circle cx="144" cy="128" r="28" fill="#EF4444" opacity="0.9" />
              <circle cx="178" cy="122" r="32" fill="#F97316" opacity="0.94" />
              <circle cx="162" cy="148" r="26" fill="#EA580C" opacity="0.9" />
              <circle cx="196" cy="142" r="21" fill="#EF4444" opacity="0.85" />
              {/* Lõi lửa vàng sáng rực */}
              <circle cx="152" cy="126" r="20" fill="#FACC15" />
              <circle cx="174" cy="134" r="22" fill="#FDE047" />
              <circle cx="136" cy="138" r="14" fill="#FEF08A" />
              {/* Tâm nổ trắng chói */}
              <circle cx="162" cy="132" r="14" fill="#FFFFFF" opacity="0.94" />
              {isCrit ? (
                <circle cx="162" cy="132" r="46" fill="none" stroke="#FEF08A" strokeWidth="4" opacity="0.85" />
              ) : null}
            </g>
          </g>
        )}

        {/* Khói bụi trắng cuộn nhẹ ở mặt đất + tia sao hình thoi trắng tại điểm va chạm */}
        <g className="vfx-dust" fill="#FAF6EE" opacity="0.8">
          <circle cx="136" cy="194" r="14" />
          <circle cx="162" cy="198" r="11" />
          <circle cx="116" cy="198" r="9" />
        </g>
        <g className="vfx-spark" fill="#FFFFFF">
          <polygon points="178,104 183,120 199,125 183,130 178,146 173,130 157,125 173,120" />
          <polygon points="136,84 139,93 148,96 139,99 136,108 133,99 124,96 133,93" opacity="0.92" />
          <polygon points="204,142 206,149 213,151 206,153 204,160 202,153 195,151 202,149" opacity="0.85" />
          <circle cx="148" cy="156" r="3.5" />
        </g>
      </g>
    </svg>
  );
}
