"use client";

import { MAP_INK } from "./map-helpers";

/** B2 (IELTS 6.5) — Đỉnh Tháp Tinh Tú (cùng baseline y = 382 cho hai nhân vật đứng vững trên bệ đá). */
export function StarlightCitadelMap({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B1942" />
          <stop offset="52%" stopColor="#52256E" />
          <stop offset="85%" stopColor="#C2514E" />
          <stop offset="100%" stopColor="#F5A45B" />
        </linearGradient>
        <linearGradient id="sc-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#565266" />
          <stop offset="100%" stopColor="#2F2C3D" />
        </linearGradient>
      </defs>

      <rect width="1280" height="330" fill="url(#sc-sky)" />
      {/* Dải ngân hà nghiêng nhẹ tạo chiều sâu đấu trường boss cuối */}
      <polygon points="180,0 440,0 880,320 620,320" fill="#E9D5FF" opacity="0.08" />
      <polygon points="820,0 1040,0 640,320 460,320" fill="#FDE68A" opacity="0.07" />

      {/* Sao nhỏ lấp lánh */}
      <g fill="#FEF9C3" opacity="0.8">
        {[
          [110, 48], [260, 82], [410, 38], [520, 96], [790, 44], [910, 88], [1090, 42], [1190, 98],
          [185, 132], [1030, 128],
        ].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r={i % 3 === 0 ? 2.4 : 1.5} />
        ))}
      </g>

      {/* Vòng thiên văn vàng xoay chậm */}
      <g transform="translate(640, 152)">
        <circle r="118" fill="#FDE047" opacity="0.09" />
        <g className="map-orbit">
          <circle r="112" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeDasharray="16 10" opacity="0.72" />
          <circle r="84" fill="none" stroke="#E9D5FF" strokeWidth="1.8" opacity="0.65" />
          <polygon points="0,-84 73,42 -73,42" fill="none" stroke="#FEF08A" strokeWidth="1.6" opacity="0.55" />
          <polygon points="0,84 73,-42 -73,-42" fill="none" stroke="#C084FC" strokeWidth="1.4" opacity="0.48" />
        </g>
        <circle r="28" fill="#FEF08A" opacity="0.28" />
      </g>

      {/* Biển mây hoàng hôn trôi chậm phía dưới chân trời */}
      <g className="map-cloud" fill="#FDBA74" opacity="0.48">
        <ellipse cx="140" cy="296" rx="200" ry="38" />
        <ellipse cx="520" cy="306" rx="260" ry="42" />
        <ellipse cx="920" cy="298" rx="240" ry="40" />
        <ellipse cx="1200" cy="304" rx="180" ry="36" />
      </g>

      {/* Hàng cột cẩm thạch cổ đổ nát hai bên sân tháp */}
      <g stroke={MAP_INK} strokeWidth="1.7" strokeLinejoin="round">
        {[120, 235, 345, 905, 1015, 1130].map((cx, i) => {
          const h = [190, 145, 112, 118, 156, 195][i];
          return (
            <g key={cx}>
              <rect x={cx} y={308 - h} width="32" height={h} fill="#B8B2C4" />
              <line x1={cx + 10} y1={308 - h + 8} x2={cx + 10} y2={304} stroke="#8D869C" strokeWidth="1.4" />
              <line x1={cx + 22} y1={308 - h + 8} x2={cx + 22} y2={304} stroke="#8D869C" strokeWidth="1.4" />
              <rect x={cx - 6} y={308 - h - 8} width="44" height="10" fill="#D5CFE0" />
              <rect x={cx - 5} y={298} width="42" height="12" fill="#9E97AD" />
            </g>
          );
        })}
      </g>

      {/* Hai trụ tinh thể ma pháp lơ lửng */}
      <g className="map-lantern" stroke={MAP_INK} strokeWidth="1.7">
        <polygon points="435,148 456,192 435,236 414,192" fill="#38BDF8" />
        <polygon points="435,148 446,192 435,236 428,192" fill="#BAE6FD" opacity="0.65" stroke="none" />
        <polygon points="845,144 866,188 845,232 824,188" fill="#C084FC" />
        <polygon points="845,144 856,188 845,232 838,188" fill="#F3E8FF" opacity="0.65" stroke="none" />
      </g>

      {/* Sàn đài đá cổ ngữ (y = 308..720) */}
      <rect y="308" width="1280" height="412" fill="url(#sc-deck)" />
      <line x1="0" y1="308" x2="1280" y2="308" stroke={MAP_INK} strokeWidth="2.2" />

      {/* Bệ đấu trung tâm (y = 318..452 — khớp baseline nhân vật y = 382) */}
      <polygon
        points="345,320 935,320 998,386 898,452 382,452 282,386"
        fill="#D6D1DE"
        stroke={MAP_INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <ellipse cx="640" cy="384" rx="235" ry="38" fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeDasharray="14 8" opacity="0.85" />
      <ellipse cx="640" cy="384" rx="170" ry="26" fill="none" stroke="#A855F7" strokeWidth="1.6" opacity="0.6" />
    </svg>
  );
}
