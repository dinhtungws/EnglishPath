"use client";

export const MAP_INK = "#2A2B2A";

interface FoliageTreeProps {
  x: number;
  baseY: number;
  trunkH: number;
  trunkW?: number;
  scale?: number;
  variant: "sage" | "forest" | "autumn" | "crimson";
}

const TREE_PALETTES = {
  sage: { dark: "#345E4A", mid: "#4C7D60", light: "#6E9E79", spec: "#8AB692" },
  forest: { dark: "#274D3A", mid: "#3A6B4C", light: "#568B64", spec: "#73A67C" },
  autumn: { dark: "#8C3320", mid: "#BA4C2E", light: "#D96F3C", spec: "#EA9658" },
  crimson: { dark: "#6E2119", mid: "#A12E22", light: "#C94832", spec: "#E06D4A" },
};

/** Cây thân gỗ có nhánh & tán lá đa tầng hữu cơ (không dùng hình tròn đơn điệu). */
export function FoliageTree({
  x,
  baseY,
  trunkH,
  trunkW = 14,
  scale = 1,
  variant,
}: FoliageTreeProps) {
  const c = TREE_PALETTES[variant];
  const topY = baseY - trunkH;

  return (
    <g transform={`translate(${x}, ${baseY})`}>
      {/* Bóng gốc cây */}
      <ellipse cx="0" cy="2" rx={trunkW * 1.4} ry="4" fill="#1A3B28" opacity="0.32" />
      {/* Thân cây hơi uốn & loe rễ + 2 nhánh rẽ */}
      <path
        d={`M${-trunkW * 0.7} 2 C${-trunkW * 0.5} ${-trunkH * 0.2} ${-trunkW * 0.45} ${-trunkH * 0.7} ${-trunkW * 0.35} ${-trunkH}
            L${trunkW * 0.35} ${-trunkH}
            C${trunkW * 0.42} ${-trunkH * 0.7} ${trunkW * 0.5} ${-trunkH * 0.2} ${trunkW * 0.72} 2 Z`}
        fill="#4E3F39"
        stroke={MAP_INK}
        strokeWidth="1.4"
      />
      <path
        d={`M${-trunkW * 0.12} ${-trunkH * 0.65} L${-trunkW * 2.1 * scale} ${-trunkH * 0.92}
            M${trunkW * 0.14} ${-trunkH * 0.58} L${trunkW * 2.2 * scale} ${-trunkH * 0.88}`}
        stroke="#4E3F39"
        strokeWidth={Math.max(4, trunkW * 0.36)}
        strokeLinecap="round"
      />
      {/* Ánh sáng dọc thân cây */}
      <line
        x1={-trunkW * 0.18}
        y1={-6}
        x2={-trunkW * 0.12}
        y2={-trunkH * 0.82}
        stroke="#6B5950"
        strokeWidth="2.2"
        opacity="0.55"
      />

      {/* Tán lá hữu cơ nhiều cụm sáng-tối chồng lớp */}
      <g transform={`translate(0, ${topY - baseY}) scale(${scale})`}>
        {/* Lớp bóng tối phía sau */}
        <g fill={c.dark}>
          <circle cx="-38" cy="4" r="30" />
          <circle cx="38" cy="8" r="32" />
          <circle cx="0" cy="-22" r="38" />
          <circle cx="-22" cy="-16" r="28" />
          <circle cx="26" cy="-14" r="29" />
          <circle cx="-54" cy="18" r="18" />
          <circle cx="52" cy="20" r="17" />
        </g>
        {/* Lớp trung gian */}
        <g fill={c.mid}>
          <circle cx="-34" cy="-6" r="26" />
          <circle cx="30" cy="-4" r="27" />
          <circle cx="-4" cy="-30" r="33" />
          <circle cx="14" cy="6" r="22" />
          <circle cx="-16" cy="8" r="21" />
          <circle cx="-46" cy="6" r="16" />
          <circle cx="46" cy="8" r="16" />
        </g>
        {/* Cụm lá đón nắng trên-trái */}
        <g fill={c.light}>
          <circle cx="-22" cy="-28" r="20" />
          <circle cx="6" cy="-38" r="22" />
          <circle cx="-38" cy="-10" r="15" />
          <circle cx="26" cy="-18" r="17" />
          <circle cx="-4" cy="-12" r="16" />
          <circle cx="16" cy="-4" r="12" />
        </g>
        {/* Điểm lá sáng rời tự nhiên */}
        <g fill={c.spec} opacity="0.88">
          <circle cx="-28" cy="-36" r="8" />
          <circle cx="-8" cy="-46" r="10" />
          <circle cx="14" cy="-40" r="7" />
          <circle cx="-42" cy="-16" r="6" />
          <circle cx="30" cy="-24" r="6" />
          <circle cx="-12" cy="-22" r="7" />
          <circle cx="48" cy="-4" r="4.5" />
          <circle cx="-54" cy="2" r="4.5" />
          <circle cx="2" cy="-54" r="5" />
        </g>
      </g>
    </g>
  );
}

/** Bụi cây rậm dọc chân tàn tích & bờ suối. */
export function LeafyBush({ x, y, scale = 1, tint = "green" }: { x: number; y: number; scale?: number; tint?: "green" | "dark" }) {
  const dark = tint === "green" ? "#2E5B42" : "#224634";
  const mid = tint === "green" ? "#457B59" : "#346348";
  const light = tint === "green" ? "#679B74" : "#4E8262";
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="4" rx="40" ry="7" fill="#183826" opacity="0.3" />
      <g fill={dark}>
        <circle cx="-24" cy="-8" r="18" />
        <circle cx="24" cy="-6" r="17" />
        <circle cx="0" cy="-16" r="24" />
      </g>
      <g fill={mid}>
        <circle cx="-18" cy="-14" r="15" />
        <circle cx="16" cy="-12" r="14" />
        <circle cx="-2" cy="-21" r="19" />
      </g>
      <g fill={light}>
        <circle cx="-12" cy="-22" r="9" />
        <circle cx="4" cy="-28" r="10" />
        <circle cx="18" cy="-18" r="7" />
        <circle cx="-26" cy="-16" r="6" />
      </g>
    </g>
  );
}

/** Tảng đá xám có vát cạnh sáng-tối & bóng đổ mặt đất. */
export function Boulder({ x, y, rx = 44, ry = 24 }: { x: number; y: number; rx?: number; ry?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx="6" cy={ry * 0.48} rx={rx * 1.1} ry={ry * 0.36} fill="#183D28" opacity="0.35" />
      <path
        d={`M${-rx} ${ry * 0.2}
            C${-rx * 0.95} ${-ry * 0.65} ${-rx * 0.35} ${-ry} ${rx * 0.15} ${-ry * 0.92}
            C${rx * 0.72} ${-ry * 0.85} ${rx} ${-ry * 0.2} ${rx * 0.95} ${ry * 0.28}
            C${rx * 0.75} ${ry * 0.62} ${-rx * 0.72} ${ry * 0.62} ${-rx} ${ry * 0.2} Z`}
        fill="#7E7A76"
        stroke={MAP_INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Mặt đá sáng phía trên */}
      <path
        d={`M${-rx * 0.78} ${-ry * 0.12}
            C${-rx * 0.65} ${-ry * 0.72} ${-rx * 0.12} ${-ry * 0.86} ${rx * 0.45} ${-ry * 0.62}
            C${rx * 0.12} ${-ry * 0.35} ${-rx * 0.32} ${-ry * 0.2} ${-rx * 0.78} ${-ry * 0.12} Z`}
        fill="#999590"
        opacity="0.7"
      />
      {/* Mặt tối sát đáy */}
      <path
        d={`M${-rx * 0.88} ${ry * 0.22}
            Q0 ${ry * 0.32} ${rx * 0.9} ${ry * 0.18}
            C${rx * 0.72} ${ry * 0.56} ${-rx * 0.68} ${ry * 0.56} ${-rx * 0.88} ${ry * 0.22} Z`}
        fill="#595653"
        opacity="0.75"
      />
    </g>
  );
}

/** Cụm cỏ vẽ nét mảnh kiểu truyện tranh. */
export function GrassTuft({ x, y, scale = 1, color = "#1F4F32" }: { x: number; y: number; scale?: number; color?: string }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none">
      <path d="M-8 0 Q-10 -8 -14 -12" />
      <path d="M-3 0 Q-4 -10 -5 -15" />
      <path d="M2 0 Q3 -9 6 -14" />
      <path d="M7 0 Q10 -6 13 -10" />
    </g>
  );
}

/** Khúc gỗ cưa nằm ngang có vân thớ & vòng gỗ (giống bên phải cổng đá trong video). */
export function FallenLog({ x, y, w = 68, h = 24 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="0" y="0" width={w} height={h} rx={h * 0.42} fill="#ABA399" stroke={MAP_INK} strokeWidth="1.4" />
      <path d={`M10 ${h * 0.35} H${w - 14} M16 ${h * 0.65} H${w - 10}`} stroke="#78716C" strokeWidth="1.1" opacity="0.7" />
      <ellipse cx={w - h * 0.22} cy={h / 2} rx={h * 0.22} ry={h * 0.44} fill="#C9C0B5" stroke={MAP_INK} strokeWidth="1.3" />
      <ellipse cx={w - h * 0.22} cy={h / 2} rx={h * 0.1} ry={h * 0.2} fill="none" stroke="#857B70" strokeWidth="1" />
    </g>
  );
}
