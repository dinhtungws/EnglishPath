"use client";

import { Boulder, GrassTuft, LeafyBush, MAP_INK } from "./map-helpers";

/** A2 — Cầu Cảng Hoàng Hôn (cùng baseline y = 382 cho hai nhân vật đứng vững trên sân đá). */
export function HarborPierMap({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="58%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id="hp-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
        <linearGradient id="hp-stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C8BCA6" />
          <stop offset="100%" stopColor="#9E917B" />
        </linearGradient>
      </defs>

      {/* Bầu trời & mặt trời kèm tia nắng cel-shaded */}
      <rect width="1280" height="240" fill="url(#hp-sky)" />
      <polygon points="870,0 1060,0 1165,220 990,220" fill="#FEF9C3" opacity="0.18" />
      <circle cx="965" cy="88" r="42" fill="#FEF08A" />
      <circle cx="965" cy="88" r="68" fill="#FEF08A" opacity="0.26" />
      {/* Chim hải âu nhỏ bay nhẹ */}
      <g stroke={MAP_INK} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.7">
        <path d="M430 96 Q438 88 446 95 Q454 88 462 96" />
        <path d="M482 114 Q488 108 494 113 Q500 108 506 114" />
      </g>

      <g className="map-cloud" fill="#FFFFFF" opacity="0.88">
        <path d="M120 88 C120 62 158 50 184 66 C204 42 252 46 266 72 C292 70 306 90 294 106 L126 106 Z" />
        <path d="M570 68 C570 46 604 38 626 52 C644 32 688 36 700 58 C724 56 736 74 724 88 L576 88 Z" />
      </g>

      {/* Mũi đá xa & ngọn hải đăng */}
      <path d="M905 245 L970 162 L1135 148 L1280 166 L1280 250 Z" fill="#6D6A66" stroke={MAP_INK} strokeWidth="1.6" />
      <path d="M970 162 L1135 148 L1280 166 L1280 182 L1130 168 L975 180 Z" fill="#4C8D63" />
      <g transform="translate(1062, 54)" stroke={MAP_INK} strokeWidth="1.8" strokeLinejoin="round">
        <polygon points="14,104 23,18 52,18 61,104" fill="#FAF6EE" />
        <polygon points="18,66 21,44 54,44 57,66" fill="#C93B2B" />
        <polygon points="15,98 17,82 58,82 60,98" fill="#C93B2B" />
        <rect x="20" y="3" width="35" height="15" rx="2" fill="#FEF08A" />
        <polygon points="15,3 37.5,-16 60,3" fill="#C93B2B" />
      </g>

      {/* Đảo xanh xa bên trái */}
      <path d="M-10 232 Q150 168 330 228 L330 245 L-10 245 Z" fill="#468C7D" />

      {/* Biển xanh ngọc & 2 thuyền buồm nhấp nhô */}
      <rect y="220" width="1280" height="90" fill="url(#hp-sea)" />
      <line x1="0" y1="220" x2="1280" y2="220" stroke="#0369A1" strokeWidth="1.4" />

      <g className="map-lantern" transform="translate(275, 165)" stroke={MAP_INK} strokeWidth="1.7" strokeLinejoin="round">
        <path d="M0 68 L84 68 L70 84 L14 84 Z" fill="#7C4A28" />
        <line x1="42" y1="8" x2="42" y2="68" strokeWidth="2.5" />
        <polygon points="42,10 78,61 42,61" fill="#FAF6EE" />
        <polygon points="39,20 12,61 39,61" fill="#FDE68A" />
      </g>
      <g className="map-lantern" style={{ animationDelay: "1.4s" }} transform="translate(765, 178) scale(0.76)" stroke={MAP_INK} strokeWidth="2" strokeLinejoin="round">
        <path d="M0 68 L84 68 L70 84 L14 84 Z" fill="#92400E" />
        <line x1="42" y1="8" x2="42" y2="68" strokeWidth="2.5" />
        <polygon points="42,10 78,61 42,61" fill="#FFFFFF" />
        <polygon points="39,20 12,61 39,61" fill="#F87171" />
      </g>

      <g className="map-glint" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round">
        <line x1="70" y1="252" x2="195" y2="252" />
        <line x1="450" y1="264" x2="585" y2="264" />
        <line x1="890" y1="248" x2="1010" y2="248" />
        <line x1="650" y1="286" x2="770" y2="286" />
      </g>

      {/* Nhà cảng mái ngói cam bên trái */}
      <g transform="translate(0, 148)" stroke={MAP_INK} strokeWidth="1.8" strokeLinejoin="round">
        <rect x="-8" y="62" width="166" height="104" fill="#F5EFE2" />
        <polygon points="-14,64 74,10 170,64" fill="#C9562B" />
        <rect x="28" y="92" width="32" height="44" rx="16" fill="#0EA5E9" />
        <rect x="92" y="92" width="32" height="44" rx="16" fill="#0EA5E9" />
      </g>

      {/* Dây cờ lễ hội */}
      <path d="M152 194 Q640 248 1098 156" fill="none" stroke={MAP_INK} strokeWidth="1.8" />
      <g stroke={MAP_INK} strokeWidth="1.3">
        {[
          [260, 206, "#DC2626"], [365, 214, "#F59E0B"], [470, 219, "#16A34A"],
          [575, 221, "#2563EB"], [680, 219, "#DC2626"], [785, 212, "#F59E0B"],
          [890, 200, "#16A34A"], [995, 182, "#2563EB"],
        ].map(([bx, by, fill], i) => (
          <polygon key={i} points={`${bx},${by} ${Number(bx) + 22},${Number(by) + 1} ${Number(bx) + 10},${Number(by) + 22}`} fill={String(fill)} />
        ))}
      </g>

      {/* Lan can đá bến cảng (y = 278..308) */}
      <rect y="276" width="1280" height="14" fill="#E7E2D8" stroke={MAP_INK} strokeWidth="1.7" />
      <g fill="#CFC8BC" stroke={MAP_INK} strokeWidth="1.4">
        {[80, 200, 320, 440, 560, 680, 800, 920, 1040, 1160].map((px) => (
          <rect key={px} x={px} y="290" width="22" height="22" />
        ))}
      </g>

      {/* Quảng trường đá lát rộng */}
      <rect y="308" width="1280" height="412" fill="url(#hp-stone)" />
      <line x1="0" y1="308" x2="1280" y2="308" stroke={MAP_INK} strokeWidth="2" />

      {/* Đường lát gạch phối cảnh tinh tế */}
      <g stroke="#7D7260" strokeWidth="1.3" opacity="0.45">
        <line x1="0" y1="358" x2="1280" y2="358" />
        <line x1="0" y1="418" x2="1280" y2="418" />
        <line x1="0" y1="490" x2="1280" y2="490" />
        <line x1="0" y1="575" x2="1280" y2="575" />
        <line x1="240" y1="308" x2="80" y2="720" />
        <line x1="460" y1="308" x2="360" y2="720" />
        <line x1="640" y1="308" x2="640" y2="720" />
        <line x1="820" y1="308" x2="920" y2="720" />
        <line x1="1040" y1="308" x2="1200" y2="720" />
      </g>

      {/* Bãi sàn đấu sáng trung tâm (y = 316..452 — khớp baseline nhân vật y = 382) */}
      <polygon
        points="365,320 915,320 970,382 885,448 395,448 310,382"
        fill="#EFE6CE"
        stroke="#A6987E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <ellipse cx="640" cy="382" rx="220" ry="38" fill="none" stroke="#CBBFA0" strokeWidth="2" strokeDasharray="10 8" />

      {/* Thảm cỏ & bụi hoa ven quảng trường */}
      <LeafyBush x={95} y={316} scale={0.95} />
      <LeafyBush x={1185} y={318} scale={1.0} />
      <Boulder x={112} y={405} rx={34} ry={17} />
      <Boulder x={1175} y={412} rx={38} ry={19} />
      <GrassTuft x={180} y={470} color="#5B6E4A" />
      <GrassTuft x={1100} y={482} color="#5B6E4A" />
    </svg>
  );
}
