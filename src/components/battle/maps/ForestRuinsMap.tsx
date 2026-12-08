"use client";

import { Boulder, FallenLog, FoliageTree, GrassTuft, LeafyBush, MAP_INK, StoneLantern } from "./map-helpers";

/**
 * A1 — Phế Tích Rừng Cổ (viewBox 1280×720) — thiết kế lại sát 1:1 theo các frame HD của video mẫu:
 * - Bầu trời xanh ngọc bạc hà + đỉnh núi tròn phía sau cổng vòm + dải hồ sáng.
 * - Rừng cây tán hữu cơ viền mực đung đưa (xanh rêu xen lá thu đỏ cam).
 * - Tháp chuông đổ bên trái + Đèn đá cổ (Toro) + Tường vòm đá vỡ phủ dây leo + Khúc gỗ cưa bên phải.
 * - Dòng suối xanh uốn lượn (y = 288..316) + Bãi cát đa giác trung tâm (y = 314..456, chân nhân vật y = 382).
 * - Thảo nguyên tiền cảnh với mảng bóng cỏ hữu cơ, bụi cỏ nét mực & 6 tảng đá đúng bố cục video.
 */
export function ForestRuinsMap({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6ECAC0" />
          <stop offset="65%" stopColor="#94DCD2" />
          <stop offset="100%" stopColor="#BCECE3" />
        </linearGradient>
        <linearGradient id="fr-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#439382" />
          <stop offset="100%" stopColor="#2F7260" />
        </linearGradient>
        <linearGradient id="fr-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3E8F5C" />
          <stop offset="52%" stopColor="#348052" />
          <stop offset="100%" stopColor="#2B6F46" />
        </linearGradient>
        <linearGradient id="fr-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DFD3A6" />
          <stop offset="100%" stopColor="#D1C28E" />
        </linearGradient>
        <linearGradient id="fr-stone" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ADA8A0" />
          <stop offset="100%" stopColor="#837E77" />
        </linearGradient>
      </defs>

      {/* Bầu trời xanh ngọc & vệt sáng chéo nhẹ giống video */}
      <rect width="1280" height="260" fill="url(#fr-sky)" />
      <polygon points="70,0 245,0 135,230 -10,230" fill="#E6FFFA" opacity="0.22" />
      <polygon points="820,0 990,0 1120,230 960,230" fill="#E6FFFA" opacity="0.16" />
      <g className="map-cloud" opacity="0.38">
        <ellipse cx="220" cy="56" rx="125" ry="22" fill="#F0FDFA" />
        <ellipse cx="980" cy="50" rx="140" ry="24" fill="#F0FDFA" />
      </g>

      {/* Đỉnh đồi trung tâm tròn mềm & dãy núi xa 2 lớp */}
      <path
        d="M-20 176 Q140 96 290 162 Q470 16 645 34 Q840 48 1045 150 Q1190 92 1300 136 L1300 250 L-20 250 Z"
        fill="url(#fr-hill)"
        opacity="0.88"
      />
      <path
        d="M-20 186 Q240 124 495 166 Q780 115 1040 160 Q1190 126 1300 156 L1300 250 L-20 250 Z"
        fill="#2C6E5B"
      />

      {/* Dải hồ sáng mỏng ở chân trời */}
      <rect y="226" width="1280" height="28" fill="#9EE2DD" />

      {/* Thảm cỏ thảo nguyên rộng */}
      <rect y="250" width="1280" height="470" fill="url(#fr-grass)" />

      {/* Các mảng bóng cỏ hữu cơ trên tiền cảnh (bám sát mảng sáng-tối của video) */}
      <path d="M-20 422 Q180 398 345 434 Q225 460 35 452 Z" fill="#286B43" opacity="0.65" />
      <path d="M88 548 Q282 480 476 538 Q565 582 392 622 Q158 640 38 596 Z" fill="#25633D" opacity="0.72" />
      <path d="M868 430 Q1052 400 1292 424 L1292 486 Q1040 476 868 430 Z" fill="#286B43" opacity="0.62" />
      <path d="M986 572 Q1142 544 1292 570 L1292 662 Q1090 676 986 620 Z" fill="#25633D" opacity="0.66" />
      <path d="M558 506 Q752 474 912 518 Q795 548 595 544 Z" fill="#4CA16C" opacity="0.34" />

      {/* Rừng cây hậu cảnh tán hữu cơ viền mực đung đưa */}
      <FoliageTree x={16} baseY={275} trunkH={186} trunkW={15} scale={1.16} variant="crimson" swayDelay="0s" />
      <FoliageTree x={158} baseY={272} trunkH={192} trunkW={12} scale={0.96} variant="sage" swayDelay="0.8s" />
      <FoliageTree x={214} baseY={278} trunkH={208} trunkW={14} scale={1.12} variant="forest" swayDelay="1.5s" />
      <FoliageTree x={294} baseY={274} trunkH={212} trunkW={15} scale={1.14} variant="forest" swayDelay="0.4s" />
      <FoliageTree x={402} baseY={268} trunkH={196} trunkW={14} scale={1.08} variant="autumn" swayDelay="1.1s" />

      <FoliageTree x={856} baseY={270} trunkH={214} trunkW={13} scale={1.02} variant="sage" swayDelay="0.6s" />
      <FoliageTree x={926} baseY={272} trunkH={152} trunkW={10} scale={0.82} variant="autumn" swayDelay="1.8s" />
      <FoliageTree x={988} baseY={278} trunkH={206} trunkW={16} scale={1.24} variant="crimson" swayDelay="0.3s" />
      <FoliageTree x={1106} baseY={276} trunkH={206} trunkW={14} scale={1.16} variant="forest" swayDelay="1.2s" />
      <FoliageTree x={1200} baseY={280} trunkH={194} trunkW={15} scale={1.12} variant="sage" swayDelay="2.0s" />

      {/* === PHẾ TÍCH THÀNH ĐÁ RÊU PHONG 1:1 THEO VIDEO === */}
      <g stroke={MAP_INK} strokeWidth="1.7" strokeLinejoin="round">
        {/* Tháp chuông đổ bên trái */}
        <polygon points="310,274 310,134 384,120 398,274" fill="#908B83" />
        <polygon points="384,120 409,130 415,274 398,274" fill="#6F6B66" />
        <path d="M310 176 H399 M310 216 H403" stroke="#57534E" strokeWidth="1.2" opacity="0.65" />
        <path d="M328 274 V212 A17 17 0 0 1 362 212 V274 Z" fill="#272523" />
        <rect x="339" y="148" width="12" height="18" rx="4" fill="#272523" />

        {/* Cột vỡ độc lập bên trái tường chính */}
        <polygon points="454,278 454,132 467,112 482,126 484,278" fill="#A9A49C" />
        <polygon points="482,126 494,136 494,278 484,278" fill="#7A7670" />
        <line x1="454" y1="184" x2="484" y2="184" stroke="#615D58" strokeWidth="1.2" />
        <line x1="454" y1="229" x2="484" y2="229" stroke="#615D58" strokeWidth="1.2" />

        {/* Tường vòm đá trung tâm đồ sộ */}
        <polygon points="502,276 502,94 558,64 718,148 776,204 776,276" fill="url(#fr-stone)" />
        {/* Thanh dầm đá vỡ gác nghiêng trên mái */}
        <polygon points="550,66 564,42 744,142 731,164" fill="#B8B3AA" />
        {/* Khối trụ chính đứng cạnh vòm */}
        <rect x="562" y="76" width="38" height="198" fill="#B0ABA3" />
        <rect x="554" y="70" width="46" height="12" fill="#C0BBB2" />
        <path d="M562 126 H600 M562 174 H600 M562 222 H600" stroke="#6E6A65" strokeWidth="1.3" />
        {/* Trụ phụ bên phải vòm */}
        <rect x="692" y="138" width="34" height="136" fill="#A09B93" />
        <path d="M692 184 H726 M692 228 H726" stroke="#6E6A65" strokeWidth="1.3" />
        {/* Ô cửa vòm có chiều sâu 3D nhìn xuyên ra trời & đồi xanh */}
        <path d="M608 266 V186 A38 38 0 0 1 684 186 V266 Z" fill="#635F5A" />
        <path d="M615 266 V189 A34 34 0 0 1 680 189 V266 Z" fill="#5CB0A0" />
        <path d="M615 244 Q648 228 680 242 V266 H615 Z" fill="#428B7A" stroke="none" />
        {/* Ô cửa chữ nhật mờ bên trái */}
        <rect x="524" y="218" width="24" height="48" fill="#595550" opacity="0.52" />

        {/* Cột vỡ bên phải */}
        <polygon points="786,276 786,164 804,154 814,166 814,276" fill="#A39E96" />
        <polygon points="826,276 826,220 848,214 852,276" fill="#8C8780" />

        {/* Bậc thềm đá 2 tầng dẫn xuống suối */}
        <rect x="504" y="262" width="268" height="12" fill="#BCB7AE" />
        <rect x="490" y="274" width="298" height="13" fill="#9E9990" />
        <line x1="600" y1="262" x2="600" y2="287" stroke="#6E6A65" strokeWidth="1.2" />
        <line x1="686" y1="262" x2="686" y2="287" stroke="#6E6A65" strokeWidth="1.2" />

        {/* Các mảnh đá vỡ nằm rải hai bên chân tàn tích */}
        <polygon points="468,286 488,274 500,286" fill="#9C978E" />
        <polygon points="740,284 764,270 784,285" fill="#908B83" />
      </g>

      {/* Dây leo & cụm rêu bám dọc tàn tích */}
      <g fill="#3E7C53" opacity="0.94">
        <path d="M518 110 Q536 146 522 184 Q544 218 532 252" fill="none" stroke="#2B593B" strokeWidth="2.5" />
        <path d="M582 192 Q564 222 574 256" fill="none" stroke="#2B593B" strokeWidth="2" />
        <path d="M652 106 Q664 136 654 166" fill="none" stroke="#2B593B" strokeWidth="2" />
        {[
          [518, 128], [528, 142], [516, 160], [534, 174], [520, 194],
          [538, 212], [526, 228], [540, 240], [574, 206], [566, 224],
          [580, 238], [564, 248], [656, 120], [666, 138], [650, 152],
          [698, 212], [712, 224], [704, 242],
        ].map(([lx, ly], i) => (
          <circle key={i} cx={lx} cy={ly} r={i % 2 === 0 ? 4.6 : 3.3} />
        ))}
      </g>

      {/* Đèn đá cổ (Toro) ngay bên trái cổng vòm — đúng vị trí trong video mẫu! */}
      <StoneLantern x={428} y={292} scale={0.96} />

      {/* Bụi cây & 3 khúc gỗ đổ hai bên tàn tích */}
      <LeafyBush x={140} y={282} scale={1.16} tint="dark" />
      <LeafyBush x={324} y={282} scale={0.95} />
      <LeafyBush x={1055} y={280} scale={1.08} />
      <LeafyBush x={1232} y={282} scale={0.96} tint="dark" />

      <FallenLog x={862} y={262} w={74} h={24} />
      <FallenLog x={918} y={266} w={64} h={22} />
      <FallenLog x={968} y={268} w={70} h={26} />

      {/* Dòng suối xanh uốn lượn + bờ cát mỏng */}
      <path
        d="M-10 294 Q180 282 370 292 Q590 302 820 292 Q1050 282 1290 295 L1290 322 Q1050 308 820 318 Q590 328 370 318 Q180 308 -10 320 Z"
        fill="#D8CBA3"
      />
      <path
        d="M-10 298 Q180 288 370 297 Q590 306 820 297 Q1050 288 1290 300 L1290 314 Q1050 302 820 312 Q590 320 370 312 Q180 302 -10 314 Z"
        fill="#3990AD"
        stroke="#225F73"
        strokeWidth="1.3"
      />
      <g className="map-glint" stroke="#CFFAFE" strokeWidth="2.4" strokeLinecap="round">
        <line x1="70" y1="305" x2="168" y2="302" />
        <line x1="340" y1="305" x2="432" y2="306" />
        <line x1="610" y1="311" x2="722" y2="309" />
        <line x1="940" y1="304" x2="1042" y2="301" />
        <line x1="1140" y1="304" x2="1228" y2="305" />
      </g>

      {/* === BÃI CÁT ĐA GIÁC TRUNG TÂM (y = 314..456) — HAI NHÂN VẬT KHÓA CHÂN TẠI y = 382 === */}
      <polygon
        points="405,314 885,314 960,336 930,368 825,382 885,420 755,456 525,456 392,420 456,382 346,368 320,336"
        fill="url(#fr-sand)"
        stroke="#B3A374"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <polygon
        points="460,330 825,330 855,378 740,428 540,428 425,378"
        fill="#E7DCB6"
        opacity="0.72"
      />
      <ellipse cx="425" cy="364" rx="28" ry="6" fill="#3B8B5A" opacity="0.22" />
      <ellipse cx="860" cy="368" rx="30" ry="6" fill="#3B8B5A" opacity="0.22" />

      {/* 6 tảng đá xám có vát cạnh & bóng đổ đúng vị trí khung hình video */}
      <Boulder x={122} y={356} rx={52} ry={26} />
      <Boulder x={372} y={322} rx={26} ry={14} />
      <Boulder x={928} y={316} rx={48} ry={22} />
      <Boulder x={1188} y={362} rx={38} ry={18} />
      <Boulder x={25} y={562} rx={68} ry={40} />
      <Boulder x={1268} y={488} rx={48} ry={34} />

      {/* Cụm cỏ & nét mực mảnh rải trên tiền cảnh */}
      <GrassTuft x={185} y={430} scale={0.95} />
      <GrassTuft x={335} y={452} scale={1.05} />
      <GrassTuft x={495} y={486} scale={0.9} />
      <GrassTuft x={958} y={465} scale={1} />
      <GrassTuft x={1090} y={495} scale={1.1} />
      <GrassTuft x={175} y={625} scale={1.25} />
      <GrassTuft x={1045} y={620} scale={1.2} />
      <GrassTuft x={260} y={518} scale={0.85} />
      <GrassTuft x={1020} y={415} scale={0.8} />
      <g stroke="#1C4B2F" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.6">
        <path d="M210 560 Q222 572 238 574" />
        <path d="M225 554 Q236 564 250 565" />
        <path d="M980 518 Q992 530 1008 532" />
        <path d="M1010 524 Q1022 536 1036 538" />
        <path d="M620 580 Q636 590 656 588" />
      </g>
    </svg>
  );
}
