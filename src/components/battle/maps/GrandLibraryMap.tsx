"use client";

import { LeafyBush, MAP_INK } from "./map-helpers";

/** B1 — Sân Thư Viện Cổ (cùng baseline y = 382 cho hai nhân vật đứng trên sân cẩm thạch). */
export function GrandLibraryMap({ className }: { className: string }) {
  const lanterns = [
    { x: 195, y: 155, d: "0s" },
    { x: 425, y: 120, d: "1.1s" },
    { x: 855, y: 122, d: "0.5s" },
    { x: 1085, y: 158, d: "1.8s" },
  ];

  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#282857" />
          <stop offset="55%" stopColor="#6B4C8A" />
          <stop offset="100%" stopColor="#E69D5C" />
        </linearGradient>
        <linearGradient id="gl-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7C776E" />
          <stop offset="100%" stopColor="#524E48" />
        </linearGradient>
      </defs>

      <rect width="1280" height="312" fill="url(#gl-sky)" />
      {/* Ánh trăng lưỡi liềm & tia sáng hoàng hôn ấm */}
      <circle cx="1090" cy="46" r="24" fill="#FEF9C3" opacity="0.85" />
      <circle cx="1100" cy="41" r="21" fill="#282857" />
      <polygon points="480,0 680,0 790,308 390,308" fill="#FDE68A" opacity="0.08" />

      {/* Mặt tiền thư viện gothic với 5 vòm kính màu ấm & giá sách */}
      <g stroke={MAP_INK} strokeWidth="1.8" strokeLinejoin="round">
        <rect x="40" y="72" width="1200" height="236" fill="#5D5852" />
        <rect x="28" y="56" width="1224" height="20" fill="#7D776F" />
        {/* Nếp gạch tường */}
        <path d="M40 125 H1240 M40 185 H1240 M40 245 H1240" stroke="#45413C" strokeWidth="1.1" opacity="0.6" />

        {[110, 340, 570, 800, 1030].map((x) => (
          <g key={x}>
            <path d={`M${x} 298 V162 A70 70 0 0 1 ${x + 140} 162 V298 Z`} fill="#36322E" />
            <path d={`M${x + 10} 298 V168 A60 60 0 0 1 ${x + 130} 168 V298 Z`} fill="#F5D08A" opacity="0.28" />
            {/* Nan cửa kính gothic */}
            <line x1={x + 70} y1="108" x2={x + 70} y2="298" stroke="#4A453F" strokeWidth="2.5" />
            <line x1={x + 12} y1="192" x2={x + 128} y2="192" stroke="#4A453F" strokeWidth="2" />
            <line x1={x + 12} y1="242" x2={x + 128} y2="242" stroke="#4A453F" strokeWidth="2" />
          </g>
        ))}

        {/* Bậc thềm đá thư viện */}
        <rect x="380" y="294" width="520" height="14" fill="#9E978D" />
      </g>

      {/* Dây thường xuân & bụi cây sân trong */}
      <LeafyBush x={92} y={306} scale={1.1} tint="dark" />
      <LeafyBush x={1188} y={306} scale={1.1} tint="dark" />
      <LeafyBush x={315} y={306} scale={0.78} />
      <LeafyBush x={965} y={306} scale={0.78} />

      {/* Đèn lồng đồng phát sáng bay lơ lửng */}
      {lanterns.map((l, i) => (
        <g key={i} className="map-lantern" style={{ animationDelay: l.d }}>
          <circle cx={l.x} cy={l.y} r="44" fill="#FDE047" opacity="0.2" />
          <circle cx={l.x} cy={l.y} r="24" fill="#FEF08A" opacity="0.32" />
          <rect x={l.x - 11} y={l.y - 16} width="22" height="30" rx="7" fill="#FEF3C7" stroke={MAP_INK} strokeWidth="1.8" />
          <rect x={l.x - 13} y={l.y - 19} width="26" height="5" rx="2" fill="#92400E" stroke={MAP_INK} strokeWidth="1.3" />
          <rect x={l.x - 12} y={l.y + 13} width="24" height="5" rx="2" fill="#92400E" stroke={MAP_INK} strokeWidth="1.3" />
        </g>
      ))}

      {/* Sân đá cẩm thạch (y = 308..720) */}
      <rect y="308" width="1280" height="412" fill="url(#gl-floor)" />
      <line x1="0" y1="308" x2="1280" y2="308" stroke={MAP_INK} strokeWidth="2" />

      {/* Thảm sân đá sáng trung tâm (y = 318..452 — khớp baseline nhân vật y = 382) */}
      <polygon
        points="350,320 930,320 990,386 895,452 385,452 290,386"
        fill="#E5DFD3"
        stroke="#9A9386"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon
        points="405,334 875,334 918,386 845,436 435,436 362,386"
        fill="none"
        stroke="#B8AE9E"
        strokeWidth="1.8"
      />
      {/* Ánh đèn ấm chiếu xuống nền sân */}
      <ellipse cx="640" cy="384" rx="250" ry="44" fill="#FEF08A" opacity="0.16" />

      {/* Hạt bụi ánh sáng bay */}
      {[
        [240, 210, "0s"], [520, 175, "1.3s"], [760, 190, "2.2s"], [1020, 205, "0.8s"],
      ].map(([x, y, d], i) => (
        <circle key={i} cx={Number(x)} cy={Number(y)} r="3.5" fill="#FEF08A" className="map-petal" style={{ animationDelay: String(d) }} />
      ))}
    </svg>
  );
}
