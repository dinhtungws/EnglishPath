"use client";

export const MAP_INK = "#252625";

interface FoliageTreeProps {
  x: number;
  baseY: number;
  trunkH: number;
  trunkW?: number;
  scale?: number;
  variant: "sage" | "forest" | "autumn" | "crimson";
  swayDelay?: string;
}

const TREE_PALETTES = {
  sage: { dark: "#2F5A46", mid: "#477A5D", light: "#6A9E76", spec: "#88B991" },
  forest: { dark: "#234A37", mid: "#37694A", light: "#538B62", spec: "#71A97B" },
  autumn: { dark: "#86301D", mid: "#BA4B2B", light: "#DC6E39", spec: "#EE9858" },
  crimson: { dark: "#681E17", mid: "#9F2C20", light: "#CA452E", spec: "#E46E4B" },
};

/**
 * Cây thân gỗ vẽ nét mực anime cel-shaded (tán lá hữu cơ có đường viền mảnh & đung đưa nhẹ theo gió —
 * khớp phong cách cây trong video mẫu thay vì cụm tròn phẳng).
 */
export function FoliageTree({
  x,
  baseY,
  trunkH,
  trunkW = 14,
  scale = 1,
  variant,
  swayDelay = "0s",
}: FoliageTreeProps) {
  const c = TREE_PALETTES[variant];
  const topY = baseY - trunkH;

  return (
    <g transform={`translate(${x}, ${baseY})`}>
      <ellipse cx="0" cy="2" rx={trunkW * 1.45} ry="4.2" fill="#173826" opacity="0.34" />

      {/* Thân cây thon tối + nhánh chữ V */}
      <path
        d={`M${-trunkW * 0.72} 2 C${-trunkW * 0.5} ${-trunkH * 0.22} ${-trunkW * 0.44} ${-trunkH * 0.7} ${-trunkW * 0.34} ${-trunkH}
            L${trunkW * 0.34} ${-trunkH}
            C${trunkW * 0.42} ${-trunkH * 0.7} ${trunkW * 0.5} ${-trunkH * 0.22} ${trunkW * 0.74} 2 Z`}
        fill="#4A3B35"
        stroke={MAP_INK}
        strokeWidth="1.5"
      />
      <path
        d={`M${-trunkW * 0.14} ${-trunkH * 0.62} L${-trunkW * 2.15 * scale} ${-trunkH * 0.9}
            M${trunkW * 0.14} ${-trunkH * 0.56} L${trunkW * 2.2 * scale} ${-trunkH * 0.87}`}
        stroke="#4A3B35"
        strokeWidth={Math.max(4, trunkW * 0.36)}
        strokeLinecap="round"
      />
      <line
        x1={-trunkW * 0.16}
        y1={-6}
        x2={-trunkW * 0.1}
        y2={-trunkH * 0.82}
        stroke="#6D5A51"
        strokeWidth="2.1"
        opacity="0.55"
      />

      {/* Tán lá có viền mực mảnh, chồng 4 lớp sáng tối và đung đưa theo gió */}
      <g transform={`translate(0, ${topY - baseY}) scale(${scale})`}>
        <g className="map-tree-sway" style={{ animationDelay: swayDelay }}>
          {/* Đường bao tán chính có nét mực cel-shaded */}
          <path
            d="M-64 16 C-72 -2 -58 -24 -42 -26 C-44 -48 -24 -64 -2 -60 C18 -68 42 -52 44 -30 C64 -26 74 -4 62 16 C56 30 34 34 18 26 C6 36 -14 34 -24 25 C-40 34 -58 28 -64 16 Z"
            fill={c.dark}
            stroke={MAP_INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Lớp lá trung gian */}
          <path
            d="M-54 8 C-60 -8 -48 -26 -34 -28 C-34 -46 -18 -58 0 -54 C18 -60 36 -46 38 -28 C54 -22 60 -4 50 10 C42 20 26 20 14 14 C2 22 -14 20 -24 14 C-38 20 -50 16 -54 8 Z"
            fill={c.mid}
          />
          {/* Cụm lá đón nắng trên-trái */}
          <g fill={c.light}>
            <path d="M-40 -14 C-44 -28 -28 -44 -12 -42 C-4 -52 16 -50 22 -36 C12 -24 -20 -10 -40 -14 Z" />
            <ellipse cx="28" cy="-16" rx="16" ry="12" />
            <ellipse cx="-26" cy="-4" rx="15" ry="11" />
          </g>
          {/* Chấm lá rời tạo cảm giác vẽ tay anime */}
          <g fill={c.spec} opacity="0.9">
            <circle cx="-26" cy="-34" r="7.5" />
            <circle cx="-6" cy="-45" r="9" />
            <circle cx="14" cy="-38" r="6.8" />
            <circle cx="-42" cy="-14" r="5.5" />
            <circle cx="32" cy="-22" r="5.8" />
            <circle cx="50" cy="-2" r="4.2" />
            <circle cx="-54" cy="4" r="4.2" />
          </g>
          {/* Nét lá mảnh bên trong tán */}
          <g stroke={MAP_INK} strokeWidth="1.1" fill="none" opacity="0.32" strokeLinecap="round">
            <path d="M-28 -18 Q-18 -24 -8 -18" />
            <path d="M12 -22 Q24 -28 34 -20" />
            <path d="M-10 4 Q2 -2 12 4" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Bụi cây rậm có nét mực mảnh dọc chân tàn tích & bờ suối. */
export function LeafyBush({
  x,
  y,
  scale = 1,
  tint = "green",
}: {
  x: number;
  y: number;
  scale?: number;
  tint?: "green" | "dark";
}) {
  const dark = tint === "green" ? "#2A583F" : "#1F4432";
  const mid = tint === "green" ? "#417A57" : "#316146";
  const light = tint === "green" ? "#679E75" : "#4E8464";

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="4" rx="41" ry="7" fill="#173624" opacity="0.32" />
      <path
        d="M-38 2 C-44 -12 -32 -26 -18 -24 C-14 -38 8 -42 18 -28 C34 -30 44 -14 38 2 C26 8 -26 8 -38 2 Z"
        fill={dark}
        stroke={MAP_INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M-31 -2 C-34 -14 -24 -24 -13 -22 C-8 -34 10 -36 16 -24 C28 -24 35 -12 30 -2 C18 3 -18 3 -31 -2 Z"
        fill={mid}
      />
      <g fill={light}>
        <circle cx="-13" cy="-21" r="8.5" />
        <circle cx="4" cy="-27" r="9.5" />
        <circle cx="19" cy="-16" r="6.8" />
        <circle cx="-25" cy="-13" r="5.5" />
      </g>
    </g>
  );
}

/** Đèn đá cổ (Toro) đặt bên trái cổng vòm đá — chi tiết đặc trưng trong mọi khung hình video! */
export function StoneLantern({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} stroke={MAP_INK} strokeWidth="1.5" strokeLinejoin="round">
      <ellipse cx="0" cy="4" rx="18" ry="4.5" fill="#1A3A28" opacity="0.35" stroke="none" />
      {/* Đế trụ đá */}
      <polygon points="-14,3 14,3 11,-5 -11,-5" fill="#8C877E" />
      <rect x="-5.5" y="-26" width="11" height="21" fill="#A39E95" />
      {/* Bệ đỡ lồng đèn */}
      <polygon points="-13,-26 13,-26 10,-32 -10,-32" fill="#9A948B" />
      {/* Khung lồng đèn có ô tối/sáng ấm */}
      <rect x="-9" y="-46" width="18" height="14" fill="#B3AEA5" />
      <rect x="-4.5" y="-43" width="9" height="8" rx="1" fill="#3B3834" />
      <circle cx="0" cy="-39" r="2.6" fill="#FDE68A" opacity="0.72" stroke="none" />
      {/* Mái chóp cong kiểu đèn cổ */}
      <polygon points="-19,-46 19,-46 12,-54 -12,-54" fill="#868178" />
      <polygon points="-12,-54 12,-54 0,-62" fill="#9E988E" />
      <circle cx="0" cy="-64" r="3" fill="#B8B3AA" />
      {/* Chấm rêu nhỏ trên mái */}
      <circle cx="-8" cy="-50" r="2.2" fill="#477A5D" stroke="none" />
      <circle cx="7" cy="-48" r="1.8" fill="#477A5D" stroke="none" />
    </g>
  );
}

/** Tảng đá xám vát cạnh cel-shaded & bóng đổ mặt đất. */
export function Boulder({ x, y, rx = 44, ry = 24 }: { x: number; y: number; rx?: number; ry?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx="6" cy={ry * 0.48} rx={rx * 1.12} ry={ry * 0.36} fill="#163B26" opacity="0.36" />
      <path
        d={`M${-rx} ${ry * 0.2}
            C${-rx * 0.95} ${-ry * 0.65} ${-rx * 0.35} ${-ry} ${rx * 0.15} ${-ry * 0.92}
            C${rx * 0.72} ${-ry * 0.85} ${rx} ${-ry * 0.2} ${rx * 0.95} ${ry * 0.28}
            C${rx * 0.75} ${ry * 0.62} ${-rx * 0.72} ${ry * 0.62} ${-rx} ${ry * 0.2} Z`}
        fill="#7E7A75"
        stroke={MAP_INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d={`M${-rx * 0.78} ${-ry * 0.12}
            C${-rx * 0.65} ${-ry * 0.72} ${-rx * 0.12} ${-ry * 0.86} ${rx * 0.45} ${-ry * 0.62}
            C${rx * 0.12} ${-ry * 0.35} ${-rx * 0.32} ${-ry * 0.2} ${-rx * 0.78} ${-ry * 0.12} Z`}
        fill="#9B9791"
        opacity="0.72"
      />
      <path
        d={`M${-rx * 0.88} ${ry * 0.22}
            Q0 ${ry * 0.32} ${rx * 0.9} ${ry * 0.18}
            C${rx * 0.72} ${ry * 0.56} ${-rx * 0.68} ${ry * 0.56} ${-rx * 0.88} ${ry * 0.22} Z`}
        fill="#585552"
        opacity="0.76"
      />
    </g>
  );
}

/** Cụm cỏ vẽ nét mực mảnh tự nhiên giống tiền cảnh trong video. */
export function GrassTuft({
  x,
  y,
  scale = 1,
  color = "#1B462C",
}: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      fill="none"
    >
      <path d="M-9 0 Q-11 -8 -15 -12" />
      <path d="M-3 0 Q-4 -10 -5 -16" />
      <path d="M2 0 Q3 -9 7 -15" />
      <path d="M8 0 Q11 -6 14 -10" />
    </g>
  );
}

/** Khúc gỗ cưa nằm ngang có vân thớ & vòng gỗ (bên phải cổng đá trong video). */
export function FallenLog({ x, y, w = 68, h = 24 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx={w * 0.5} cy={h + 1} rx={w * 0.48} ry="4" fill="#183A26" opacity="0.3" />
      <rect x="0" y="0" width={w} height={h} rx={h * 0.42} fill="#ADA59A" stroke={MAP_INK} strokeWidth="1.5" />
      <path d={`M10 ${h * 0.34} H${w - 14} M16 ${h * 0.66} H${w - 10}`} stroke="#78716C" strokeWidth="1.15" opacity="0.72" />
      <ellipse cx={w - h * 0.22} cy={h / 2} rx={h * 0.22} ry={h * 0.44} fill="#CCC3B7" stroke={MAP_INK} strokeWidth="1.4" />
      <ellipse cx={w - h * 0.22} cy={h / 2} rx={h * 0.1} ry={h * 0.2} fill="none" stroke="#857B70" strokeWidth="1" />
    </g>
  );
}
