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
 * Hiệu ứng chiêu thức vẽ cong vuốt nhọn (tapered anime slash arcs — KHÔNG dùng vạch thẳng thô):
 * - Kỵ sĩ: Vòng chém bán nguyệt trắng-sáng rực rộng trùm qua mục tiêu (y hệt frame trong video mẫu)
 * - Chiến binh rìu: Vệt bổ rìu cam-vàng lớn + sóng chấn động mặt đất + đá vụn văng
 * - Sát thủ: Hai vệt chém cong sắc vuốt nhọn (tím than & ngọc lục) kiểu sát thủ anime
 * - Pháp sư: Vòng ma pháp phối cảnh 3D dưới chân mục tiêu + chùm tia tinh thể xanh-vàng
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
        <linearGradient id={`${uid}-whiteArc`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="100%" stopColor={isCrit ? "#FDE047" : "#E0F2FE"} stopOpacity="0.9" />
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
        {/* Kỵ sĩ: Vòng chém bán nguyệt trắng rộng trùm phía trên giống hệt crop_step_158_shot_5 */}
        {heroId === "knight" && (
          <g filter={`url(#${uid}-glow)`} className="vfx-axe-cleave">
            {/* Hào quang mờ phía ngoài */}
            <path
              d="M28 192 C12 96 76 16 154 20 C228 24 268 106 238 194
                 C250 116 212 48 150 44 C86 40 36 106 44 192 Z"
              fill="#FFFFFF"
              opacity="0.48"
            />
            {/* Lưỡi chém chính vuốt nhọn hai đầu */}
            <path
              d="M36 190 C22 102 82 26 152 30 C218 34 256 108 232 192
                 C242 122 206 58 148 54 C90 50 44 114 48 190 Z"
              fill={`url(#${uid}-whiteArc)`}
            />
            {isCrit ? (
              <path
                d="M52 178 C46 108 94 46 150 48 C202 50 234 110 218 178
                   C224 122 194 68 148 66 C100 64 60 118 58 178 Z"
                fill="#FDE047"
                opacity="0.85"
              />
            ) : null}
          </g>
        )}

        {/* Chiến binh rìu: Bổ dọc mạnh vuốt nhọn + chấn động đất + đá văng */}
        {heroId === "axe" && (
          <g className="vfx-axe-cleave">
            <g filter={`url(#${uid}-glow)`}>
              <path
                d="M52 24 C146 12 222 86 226 194 C194 126 138 76 52 24 Z"
                fill={`url(#${uid}-axeArc)`}
              />
              <path
                d="M78 36 C152 32 208 98 214 188 C186 128 140 82 78 36 Z"
                fill="#FFFFFF"
                opacity="0.92"
              />
              {/* Sóng chấn động nằm dẹt trên mặt đất */}
              <ellipse cx="182" cy="196" rx="74" ry="15" fill="none" stroke="#FEF08A" strokeWidth="5" opacity="0.9" />
              <ellipse cx="182" cy="196" rx="48" ry="9" fill="#F97316" opacity="0.45" />
            </g>
            <g fill="#78716C" stroke="#231F20" strokeWidth="1.4">
              <polygon points="134,186 144,176 150,188" />
              <polygon points="212,184 224,174 228,187" />
              <polygon points="174,172 183,160 190,173" />
              <circle cx="156" cy="164" r="3.5" />
            </g>
          </g>
        )}

        {/* Sát thủ: Hai vệt chém cong sắc lẹm (vệt tím than + vệt sáng trắng-ngọc) */}
        {heroId === "assassin" && (
          <g filter={`url(#${uid}-glow)`} className="vfx-axe-cleave">
            {/* Vệt chém cong thứ nhất (vung chéo xuống) */}
            <path
              d="M46 66 C118 52 194 98 238 178 C182 124 122 88 46 66 Z"
              fill={`url(#${uid}-sinDark)`}
            />
            <path
              d="M66 72 C126 64 188 106 226 170 C178 124 128 92 66 72 Z"
              fill="#FFFFFF"
              opacity="0.92"
            />
            {/* Vệt chém cong thứ hai (hất ngược lên) */}
            <path
              d="M62 178 C118 118 182 78 242 56 C192 104 136 144 62 178 Z"
              fill={`url(#${uid}-sinGreen)`}
            />
            <path
              d="M84 168 C130 122 182 88 228 66 C186 104 142 136 84 168 Z"
              fill="#FFFFFF"
              opacity="0.92"
            />
          </g>
        )}

        {/* Pháp sư: Vòng phép phối cảnh 3D trên mặt đất + tia tinh thể xanh-vàng */}
        {heroId === "mage" && (
          <g filter={`url(#${uid}-glow)`}>
            <g transform="translate(175, 192) scale(1, 0.34)">
              <g className="vfx-magic-ring" fill="none" stroke="#84CC16">
                <circle r="76" strokeWidth="6" strokeDasharray="18 10" />
                <circle r="54" strokeWidth="3.5" stroke="#ECFCCB" />
                <polygon points="0,-54 47,27 -47,27" strokeWidth="3.5" stroke="#34D399" />
              </g>
            </g>
            <g className="vfx-magic-bolts">
              {/* Cột năng lượng tinh thể giáng xuống */}
              <polygon points="104,18 184,180 162,186 84,30" fill="#84CC16" opacity="0.82" />
              <polygon points="100,24 176,178 168,181 92,28" fill="#FFFFFF" />
              <polygon points="154,12 204,166 190,170 140,20" fill="#34D399" opacity="0.75" />
              <circle cx="175" cy="182" r="24" fill="#ECFCCB" opacity="0.88" />
            </g>
          </g>
        )}

        {/* Khói bụi trắng cuộn nhẹ ở mặt đất + tia sáng hình thoi tại điểm va chạm */}
        <g className="vfx-dust" fill="#FAF6EE" opacity="0.78">
          <circle cx="136" cy="194" r="14" />
          <circle cx="162" cy="198" r="11" />
          <circle cx="116" cy="198" r="9" />
        </g>
        <g className="vfx-spark" fill="#FFFFFF">
          <polygon points="178,108 183,124 199,129 183,134 178,150 173,134 157,129 173,124" />
          <polygon points="138,88 141,96 149,99 141,102 138,110 135,102 127,99 135,96" opacity="0.9" />
          <circle cx="206" cy="154" r="4" />
          <circle cx="148" cy="156" r="3" />
        </g>
      </g>
    </svg>
  );
}
