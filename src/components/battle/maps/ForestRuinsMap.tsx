"use client";

import { Boulder, FallenLog, FoliageTree, GrassTuft, LeafyBush, MAP_INK } from "./map-helpers";

/**
 * A1 — Phế Tích Rừng Cổ (viewBox 1280×720).
 * Tỷ lệ dọc cố định:
 * - Chân cổng đá & thềm gỗ: y = 266..288
 * - Dòng suối xanh uốn lượn: y = 288..314
 * - Bãi cát đa giác giao chiến: y = 308..456 (hai nhân vật đứng cố định tại y = 380!)
 * - Thảo nguyên tiền cảnh: y = 456..720 (thẻ câu hỏi đặt gọn bên dưới y = 468, không che sân!)
 */
export function ForestRuinsMap({ className }: { className: string }) {
  const petals = [
    { x: 250, y: 120, color: "#FCA5A5", delay: "0s" },
    { x: 460, y: 95, color: "#FFFFFF", delay: "1.4s" },
    { x: 640, y: 115, color: "#FEF08A", delay: "2.3s" },
    { x: 840, y: 100, color: "#F87171", delay: "0.7s" },
    { x: 960, y: 125, color: "#FFFFFF", delay: "3.1s" },
    { x: 1110, y: 90, color: "#FDE68A", delay: "1.9s" },
  ];

  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7FD2C0" />
          <stop offset="100%" stopColor="#B8EAE0" />
        </linearGradient>
        <linearGradient id="fr-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B8B5A" />
          <stop offset="55%" stopColor="#327D50" />
          <stop offset="100%" stopColor="#2B6E46" />
        </linearGradient>
        <linearGradient id="fr-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCD0A4" />
          <stop offset="100%" stopColor="#CFC08D" />
        </linearGradient>
        <linearGradient id="fr-stone" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#A8A39C" />
          <stop offset="100%" stopColor="#827D77" />
        </linearGradient>
      </defs>

      {/* Bầu trời xanh ngọc bạc hà */}
      <rect width="1280" height="260" fill="url(#fr-sky)" />
      <g className="map-cloud" opacity="0.35">
        <ellipse cx="210" cy="60" rx="115" ry="22" fill="#F0FDFA" />
        <ellipse cx="970" cy="54" rx="135" ry="24" fill="#F0FDFA" />
      </g>

      {/* Dãy đồi xa 2 lớp tạo chiều sâu khí quyển */}
      <path d="M-20 175 Q140 85 280 170 Q420 20 640 42 Q880 58 1060 155 Q1190 95 1300 140 L1300 250 L-20 250 Z" fill="#468C7D" opacity="0.82" />
      <path d="M-20 185 Q240 120 490 165 Q780 112 1040 162 Q1190 125 1300 158 L1300 250 L-20 250 Z" fill="#327462" />

      {/* Dải hồ sáng mỏng ở chân trời */}
      <rect y="226" width="1280" height="28" fill="#A6E4DF" />

      {/* Thảm cỏ thảo nguyên rộng */}
      <rect y="250" width="1280" height="470" fill="url(#fr-grass)" />

      {/* Các mảng bóng cỏ & mảng sáng hữu cơ trên tiền cảnh (giống hệt video gốc!) */}
      <path d="M-20 420 Q180 398 340 432 Q220 458 40 450 Z" fill="#276942" opacity="0.65" />
      <path d="M90 545 Q280 482 470 538 Q560 578 390 618 Q160 638 40 595 Z" fill="#25643E" opacity="0.7" />
      <path d="M870 432 Q1050 402 1290 425 L1290 485 Q1040 475 870 432 Z" fill="#276942" opacity="0.6" />
      <path d="M990 575 Q1140 545 1290 572 L1290 660 Q1090 675 990 620 Z" fill="#25643E" opacity="0.65" />
      <path d="M580 510 Q760 478 900 520 Q790 548 610 542 Z" fill="#459865" opacity="0.35" />

      {/* Rừng cây hậu cảnh (tán lá hữu cơ 4 tầng, xen xanh rêu & lá thu đỏ cam) */}
      <FoliageTree x={20} baseY={275} trunkH={185} trunkW={15} scale={1.15} variant="crimson" />
      <FoliageTree x={165} baseY={272} trunkH={190} trunkW={12} scale={0.95} variant="sage" />
      <FoliageTree x={215} baseY={278} trunkH={205} trunkW={14} scale={1.1} variant="forest" />
      <FoliageTree x={295} baseY={274} trunkH={210} trunkW={16} scale={1.15} variant="forest" />
      <FoliageTree x={402} baseY={268} trunkH={195} trunkW={14} scale={1.08} variant="autumn" />

      <FoliageTree x={858} baseY={270} trunkH={215} trunkW={13} scale={1.02} variant="sage" />
      <FoliageTree x={985} baseY={278} trunkH={205} trunkW={16} scale={1.25} variant="crimson" />
      <FoliageTree x={928} baseY={272} trunkH={145} trunkW={9} scale={0.78} variant="autumn" />
      <FoliageTree x={1102} baseY={276} trunkH={205} trunkW={14} scale={1.15} variant="forest" />
      <FoliageTree x={1195} baseY={280} trunkH={192} trunkW={15} scale={1.1} variant="sage" />

      {/* === PHẾ TÍCH THÀNH ĐÁ RÊU PHONG CHI TIẾT (3D bevel + mạch gạch + dây leo) === */}
      <g stroke={MAP_INK} strokeWidth="1.6" strokeLinejoin="round">
        {/* Tháp chuông đổ bên trái */}
        <polygon points="315,274 315,134 388,120 400,274" fill="#8C8780" />
        <polygon points="388,120 412,130 418,274 400,274" fill="#6E6A65" />
        <path d="M315 178 H402 M315 218 H406" stroke="#57534E" strokeWidth="1.2" opacity="0.65" />
        <path d="M332 274 V212 A17 17 0 0 1 366 212 V274 Z" fill="#2A2826" />
        <rect x="342" y="148" width="12" height="18" rx="4" fill="#2A2826" />

        {/* Cột vỡ độc lập bên trái tường chính */}
        <polygon points="452,278 452,132 465,112 480,126 482,278" fill="#A6A19A" />
        <polygon points="480,126 492,136 492,278 482,278" fill="#78746E" />
        <line x1="452" y1="185" x2="482" y2="185" stroke="#615D58" strokeWidth="1.2" />
        <line x1="452" y1="230" x2="482" y2="230" stroke="#615D58" strokeWidth="1.2" />

        {/* Tường vòm đá trung tâm đồ sộ */}
        <polygon points="502,276 502,94 558,64 718,148 775,204 775,276" fill="url(#fr-stone)" />
        {/* Thanh dầm đá vỡ gác nghiêng trên mái (đặc trưng của phế tích trong video!) */}
        <polygon points="552,66 565,42 742,142 730,164" fill="#B5B0A8" />
        {/* Khối trụ chính đứng cạnh vòm */}
        <rect x="562" y="76" width="38" height="198" fill="#ACA7A0" />
        <rect x="554" y="70" width="46" height="12" fill="#BDB8B0" />
        <path d="M562 126 H600 M562 174 H600 M562 222 H600" stroke="#6E6A65" strokeWidth="1.3" />
        {/* Trụ phụ bên phải vòm */}
        <rect x="692" y="138" width="34" height="136" fill="#9E9992" />
        <path d="M692 184 H726 M692 228 H726" stroke="#6E6A65" strokeWidth="1.3" />
        {/* Ô cửa vòm có viền chiều sâu 3D nhìn xuyên ra trời & đồi */}
        <path d="M608 266 V186 A38 38 0 0 1 684 186 V266 Z" fill="#635F5A" />
        <path d="M615 266 V189 A34 34 0 0 1 680 189 V266 Z" fill="#5CA89A" />
        <path d="M615 245 Q648 228 680 242 V266 H615 Z" fill="#468C7D" stroke="none" />
        {/* Ô cửa chữ nhật tối bên dưới trái */}
        <rect x="524" y="218" width="24" height="48" fill="#595550" opacity="0.55" />

        {/* Cột vỡ bên phải */}
        <polygon points="786,276 786,164 804,154 814,166 814,276" fill="#A19C95" />
        <polygon points="826,276 826,220 848,214 852,276" fill="#8C8780" />

        {/* Bậc thềm đá 2 tầng dẫn xuống suối */}
        <rect x="504" y="262" width="268" height="12" fill="#B8B3AA" />
        <rect x="492" y="274" width="294" height="13" fill="#9C978E" />
        <line x1="600" y1="262" x2="600" y2="287" stroke="#6E6A65" strokeWidth="1.2" />
        <line x1="686" y1="262" x2="686" y2="287" stroke="#6E6A65" strokeWidth="1.2" />
      </g>

      {/* Dây leo & lá rêu xanh bám dọc tàn tích */}
      <g fill="#427A54" opacity="0.92">
        <path d="M518 112 Q536 146 522 184 Q544 218 532 252" fill="none" stroke="#2E5B3E" strokeWidth="2.5" />
        <path d="M582 192 Q564 222 574 256" fill="none" stroke="#2E5B3E" strokeWidth="2" />
        <path d="M652 106 Q664 136 654 166" fill="none" stroke="#2E5B3E" strokeWidth="2" />
        {[
          [518, 128], [528, 142], [516, 160], [534, 174], [520, 194],
          [538, 212], [526, 228], [540, 240], [574, 206], [566, 224],
          [580, 238], [564, 248], [656, 120], [666, 138], [650, 152],
          [698, 212], [712, 224], [704, 242],
        ].map(([lx, ly], i) => (
          <circle key={i} cx={lx} cy={ly} r={i % 2 === 0 ? 4.5 : 3.2} />
        ))}
      </g>

      {/* Bụi cây & khúc gỗ đổ hai bên tàn tích */}
      <LeafyBush x={142} y={282} scale={1.15} tint="dark" />
      <LeafyBush x={326} y={282} scale={0.95} />
      <LeafyBush x={1055} y={280} scale={1.08} />
      <LeafyBush x={1232} y={282} scale={0.95} tint="dark" />

      <FallenLog x={862} y={262} w={74} h={24} />
      <FallenLog x={918} y={266} w={64} h={22} />
      <FallenLog x={968} y={268} w={70} h={26} />

      {/* Dòng suối xanh uốn lượn + bờ cát mỏng */}
      <path
        d="M-10 294 Q180 282 370 292 Q590 302 820 292 Q1050 282 1290 295 L1290 322 Q1050 308 820 318 Q590 328 370 318 Q180 308 -10 320 Z"
        fill="#D6C9A2"
      />
      <path
        d="M-10 298 Q180 288 370 297 Q590 306 820 297 Q1050 288 1290 300 L1290 314 Q1050 302 820 312 Q590 320 370 312 Q180 302 -10 314 Z"
        fill="#3B8EA8"
        stroke="#225F73"
        strokeWidth="1.2"
      />
      {/* Ánh gợn nước chuyển động */}
      <g className="map-glint" stroke="#BAE6FD" strokeWidth="2.4" strokeLinecap="round">
        <line x1="70" y1="305" x2="165" y2="302" />
        <line x1="340" y1="305" x2="430" y2="306" />
        <line x1="610" y1="311" x2="720" y2="309" />
        <line x1="940" y1="304" x2="1040" y2="301" />
        <line x1="1140" y1="304" x2="1225" y2="305" />
      </g>

      {/* === BÃI CÁT ĐA GIÁC TRUNG TÂM (y = 310..456) — HAI NHÂN VẬT ĐỨNG TẠI y = 382 === */}
      <polygon
        points="405,314 885,314 960,336 930,368 825,382 885,420 755,456 525,456 392,420 456,382 346,368 320,336"
        fill="url(#fr-sand)"
        stroke="#B0A072"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Vùng cát sáng hơn ở giữa nơi giao chiến */}
      <polygon
        points="460,330 825,330 855,378 740,428 540,428 425,378"
        fill="#E4D9B2"
        opacity="0.72"
      />
      {/* Mảng bóng cỏ nhỏ ăn nhẹ vào mép cát */}
      <ellipse cx="425" cy="364" rx="28" ry="6" fill="#3B8B5A" opacity="0.22" />
      <ellipse cx="860" cy="368" rx="30" ry="6" fill="#3B8B5A" opacity="0.22" />

      {/* Đá tảng xám có vát cạnh & bóng đổ rải quanh sân (y hệt bố cục video) */}
      <Boulder x={122} y={356} rx={52} ry={26} />
      <Boulder x={372} y={322} rx={26} ry={14} />
      <Boulder x={928} y={316} rx={48} ry={22} />
      <Boulder x={1188} y={362} rx={38} ry={18} />
      <Boulder x={25} y={562} rx={68} ry={40} />
      <Boulder x={1268} y={488} rx={48} ry={34} />

      {/* Cụm cỏ vẽ nét mảnh tự nhiên */}
      <GrassTuft x={185} y={430} scale={0.95} />
      <GrassTuft x={335} y={452} scale={1.05} />
      <GrassTuft x={495} y={486} scale={0.9} />
      <GrassTuft x={958} y={465} scale={1} />
      <GrassTuft x={1090} y={495} scale={1.1} />
      <GrassTuft x={175} y={625} scale={1.25} />
      <GrassTuft x={1045} y={620} scale={1.2} />
      <GrassTuft x={260} y={518} scale={0.85} />
      <GrassTuft x={1020} y={415} scale={0.8} />

      {/* Cánh hoa & lá rụng bay chậm qua phế tích */}
      {petals.map((p, i) => (
        <g key={i} className="map-petal" style={{ animationDelay: p.delay }}>
          <polygon
            points={`${p.x},${p.y} ${p.x + 7},${p.y + 3} ${p.x + 2},${p.y + 9} ${p.x - 4},${p.y + 5}`}
            fill={p.color}
            opacity="0.9"
          />
        </g>
      ))}
    </svg>
  );
}
