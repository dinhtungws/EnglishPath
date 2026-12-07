"use client";

import type { HeroId } from "../types";

const INK = "#231F20";

/** Định nghĩa gradient cel-shading (ánh sáng từ trên-trái xuống dưới-phải) cho 4 nhân vật. */
export function FighterDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {/* Da mặt ấm 3D nhẹ */}
      <linearGradient id={`${uid}-skin`} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
        <stop offset="0%" stopColor="#FFE4C4" />
        <stop offset="65%" stopColor="#F3C39B" />
        <stop offset="100%" stopColor="#D69E74" />
      </linearGradient>
      {/* Thép giáp Kỵ sĩ */}
      <linearGradient id={`${uid}-steel`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stopColor="#CFD6DC" />
        <stop offset="48%" stopColor="#949EA6" />
        <stop offset="100%" stopColor="#606A73" />
      </linearGradient>
      {/* Lưỡi kiếm/rìu */}
      <linearGradient id={`${uid}-blade`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F1F5F9" />
        <stop offset="55%" stopColor="#B8C2CC" />
        <stop offset="100%" stopColor="#7C8792" />
      </linearGradient>
      {/* Áo choàng đỏ Kỵ sĩ */}
      <linearGradient id={`${uid}-red`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#DC2626" />
        <stop offset="100%" stopColor="#88131B" />
      </linearGradient>
      {/* Mũ lông gấu Chiến binh rìu */}
      <linearGradient id={`${uid}-fur`} x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor="#6B5647" />
        <stop offset="55%" stopColor="#4F3E32" />
        <stop offset="100%" stopColor="#352820" />
      </linearGradient>
      {/* Áo chẽn xanh xám Chiến binh rìu */}
      <linearGradient id={`${uid}-navy`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4F6B7E" />
        <stop offset="100%" stopColor="#2F424F" />
      </linearGradient>
      {/* Mũ & áo choàng xanh Sát thủ */}
      <linearGradient id={`${uid}-green`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
        <stop offset="0%" stopColor="#2E9E58" />
        <stop offset="58%" stopColor="#1E7B43" />
        <stop offset="100%" stopColor="#12512B" />
      </linearGradient>
      {/* Mũ & áo chùng tím Pháp sư */}
      <linearGradient id={`${uid}-purple`} x1="0.2" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor="#5C548A" />
        <stop offset="55%" stopColor="#3E3763" />
        <stop offset="100%" stopColor="#251F40" />
      </linearGradient>
      {/* Ngọc phát sáng Pháp sư */}
      <radialGradient id={`${uid}-orb`} cx="35%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#ECFCCB" />
        <stop offset="45%" stopColor="#84CC16" />
        <stop offset="100%" stopColor="#15803D" />
      </radialGradient>
    </defs>
  );
}

/** Áo choàng phía sau (nhiều nếp gấp, lay động theo trạng thái). */
export function HeroCape({ heroId, uid }: { heroId: HeroId; uid: string }) {
  switch (heroId) {
    case "knight":
      return (
        <g>
          <path
            d="M47 58 C38 66 32 79 30 92 C35 95 42 93 46 89 C48 92 52 91 54 87 L56 61 Z"
            fill={`url(#${uid}-red)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M44 64 C39 74 37 83 36 90" fill="none" stroke="#7F1D1D" strokeWidth="1.3" opacity="0.65" />
        </g>
      );
    case "assassin":
      return (
        <g>
          <path
            d="M48 56 C38 64 31 78 29 92 C34 94 39 91 42 87 C45 92 50 91 53 86 L57 60 Z"
            fill={`url(#${uid}-green)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M44 62 C39 73 36 82 35 89" fill="none" stroke="#0D3B1F" strokeWidth="1.3" opacity="0.65" />
        </g>
      );
    case "mage":
      return (
        <path
          d="M47 60 C39 69 34 80 34 91 C41 94 49 92 54 88 L56 62 Z"
          fill="#6B214A"
          stroke={INK}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      );
    case "axe":
      return (
        <path
          d="M47 60 C40 68 35 79 35 89 C41 91 48 89 52 85 L55 62 Z"
          fill="#5C4033"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
  }
}

/** Hai chân ngắn có ủng bo tròn cel-shaded. */
export function HeroLeg({ heroId, x, dark }: { heroId: HeroId; x: number; dark?: boolean }) {
  const palette: Record<HeroId, { top: string; boot: string }> = {
    knight: { top: dark ? "#4B5563" : "#6B7280", boot: dark ? "#525B64" : "#808B96" },
    axe: { top: dark ? "#4A4640" : "#615B54", boot: dark ? "#473226" : "#634634" },
    assassin: { top: dark ? "#3B312B" : "#4E4139", boot: dark ? "#7A4929" : "#A06139" },
    mage: { top: dark ? "#2B2542" : "#3B3359", boot: dark ? "#4D3725" : "#6B4E35" },
  };
  const c = palette[heroId];

  return (
    <g>
      <rect x={x} y="82" width="11" height="9" rx="3.5" fill={c.top} stroke={INK} strokeWidth="1.7" />
      {/* Ủng chĩa nhẹ sang phải theo hướng nhìn 3/4 */}
      <path
        d={`M${x} 89 H${x + 11} L${x + 14} 95 C${x + 14} 97.5 ${x + 11} 98.5 ${x + 6} 98.5 H${x + 2} C${x} 98.5 ${x - 0.5} 97 ${x} 95 Z`}
        fill={c.boot}
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d={`M${x + 2} 91 H${x + 9}`} stroke="#FFFFFF" strokeWidth="1" opacity="0.28" strokeLinecap="round" />
    </g>
  );
}

/** Thân áo/giáp 3/4 chi tiết theo đúng tạo hình video gốc. */
export function HeroTorso({ heroId, uid }: { heroId: HeroId; uid: string }) {
  switch (heroId) {
    case "knight":
      return (
        <g>
          {/* Giáp ngực cong mềm */}
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 68 87 60 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Bóng sáng giáp ngực */}
          <path d="M51 58 C57 57 65 57 70 59" stroke="#E5E9ED" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          {/* Huy hiệu đỏ nhỏ trên ngực */}
          <circle cx="57" cy="67" r="3.4" fill="#DC2626" stroke={INK} strokeWidth="1.3" />
          <path d="M55 70 L59 70 L57 73.5 Z" fill="#F87171" />
          {/* Đai giáp + khóa */}
          <path d="M45 75 Q60 78 75 75 L75 80 Q60 83 45 80 Z" fill="#464E56" stroke={INK} strokeWidth="1.6" />
          <rect x="61" y="75.5" width="6" height="5" rx="1" fill="#CBD5E1" stroke={INK} strokeWidth="1.2" />
          {/* Cầu vai thép */}
          <path
            d="M42 62 C41 56 47 53 53 56 C55 60 51 66 44 66 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="1.7"
          />
        </g>
      );
    case "axe":
      return (
        <g>
          {/* Áo chẽn xanh xám kiểu viking/thợ săn */}
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 67 87 59 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-navy)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Dải viền lông trắng quanh eo */}
          <path d="M44 73 Q60 76 76 73 L76 78 Q60 81 44 78 Z" fill="#E7E5E4" stroke={INK} strokeWidth="1.4" />
          {/* Dây da chéo nâu */}
          <path d="M48 56 L72 79" stroke="#854D2E" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M48 56 L72 79" stroke={INK} strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          {/* Đai nâu + khóa đồng tròn lớn */}
          <path d="M45 76 Q60 79 75 76 L75 81 Q60 84 45 81 Z" fill="#713F26" stroke={INK} strokeWidth="1.5" />
          <circle cx="63" cy="79" r="4.2" fill="#B45309" stroke={INK} strokeWidth="1.4" />
          <circle cx="63" cy="79" r="1.8" fill="#FDE68A" />
          {/* Vai da viền đỏ */}
          <path d="M42 62 C42 56 48 54 54 57 C55 62 50 67 44 67 Z" fill="#7C3F2C" stroke={INK} strokeWidth="1.7" />
        </g>
      );
    case "assassin":
      return (
        <g>
          {/* Thân áo choàng rừng xanh */}
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 67 87 59 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-green)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Yếm cổ chữ V + nếp vải */}
          <path
            d="M46 57 L62 72 L75 59 L74 55 H47 Z"
            fill="#196638"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Dây đeo túi da vai nâu */}
          <path d="M46 58 L54 75" stroke="#9A5B32" strokeWidth="3.5" strokeLinecap="round" />
          {/* Thắt lưng da có túi đựng dao */}
          <path d="M45 75 Q60 78 75 75 L75 80 Q60 83 45 80 Z" fill="#6E4427" stroke={INK} strokeWidth="1.6" />
          <rect x="61" y="75.5" width="5.5" height="5" rx="1" fill="#D1D5DB" stroke={INK} strokeWidth="1.2" />
          <rect x="51" y="75" width="6" height="6" rx="1.2" fill="#8C5630" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    case "mage":
      return (
        <g>
          {/* Áo chùng tím xòe nhẹ */}
          <path
            d="M45 59 C45 55 52 54 60 54 C69 54 75 56 75 61 L78 84 C70 88 50 88 42 84 Z"
            fill={`url(#${uid}-purple)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Cổ áo xếp tầng */}
          <path
            d="M44 61 Q60 68 76 61 L74 55 Q60 60 46 55 Z"
            fill="#564E82"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Hàng khuy vàng nhỏ + đai */}
          <circle cx="62" cy="69" r="1.7" fill="#FCD34D" />
          <circle cx="62" cy="75" r="1.7" fill="#FCD34D" />
          <path d="M44 77 Q60 80 76 77" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
        </g>
      );
  }
}

/** Đầu chibi 3/4 tròn mềm có cel-shading, ánh sáng & chi tiết y hệt video gốc. */
export function HeroHead({ heroId, isKo, uid }: { heroId: HeroId; isKo: boolean; uid: string }) {
  const eyes = isKo ? (
    <g stroke={INK} strokeWidth="2" strokeLinecap="round">
      <path d="M58 40 L63 45 M63 40 L58 45" />
      <path d="M70 40 L75 45 M75 40 L70 45" />
    </g>
  ) : (
    <g>
      {/* Mắt tròn dọc kiểu chibi 3/4: mắt phải hơi sát mép mặt tạo chiều sâu */}
      <ellipse cx="61.5" cy="42.5" rx="2.5" ry="3.3" fill={INK} />
      <ellipse cx="73" cy="42" rx="2.1" ry="3.1" fill={INK} />
      <circle cx="62.4" cy="41.2" r="0.95" fill="#FFFFFF" />
      <circle cx="73.6" cy="40.8" r="0.85" fill="#FFFFFF" />
      {/* Má hồng rất nhẹ */}
      <ellipse cx="56.5" cy="46.2" rx="2.6" ry="1.3" fill="#E88B72" opacity="0.45" />
    </g>
  );

  switch (heroId) {
    case "knight":
      return (
        <g>
          {/* Mũ giáp kỵ sĩ tròn cao có sọc nổi trên đỉnh (y hệt crop_step_8_shot_5) */}
          <path
            d="M38 38 C36 20 46 11 60 11 C74 11 82 20 82 36 C82 49 74 58 60 58 C45 58 38 50 38 38 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Ánh phản chiếu kim loại mềm trên trán mũ */}
          <path
            d="M44 25 C49 16 61 14 70 18"
            fill="none"
            stroke="#EEF2F6"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Các rãnh gân dọc trên tấm trán mũ */}
          <path d="M62 14 C64 20 65 26 65 32" fill="none" stroke="#4B5563" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M69 16 C72 21 73 27 73 32" fill="none" stroke="#4B5563" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M55 15 C56 21 56 26 56 32" fill="none" stroke="#4B5563" strokeWidth="1.4" strokeLinecap="round" />
          {/* Khe mặt lộ vùng mắt ấm */}
          <path
            d="M49 36 C56 34 71 34 80 37 L79 47 C70 49 56 49 49 46 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Mái che trán mũ đè nhẹ xuống tạo bóng */}
          <path
            d="M44 35 C55 30 71 30 83 35 C81 38 76 38 71 37 C62 35 52 36 44 37 Z"
            fill="#8C96A0"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Phần cằm giáp */}
          <path d="M43 49 Q62 54 79 49" fill="none" stroke="#4B5563" strokeWidth="1.5" />
          {eyes}
        </g>
      );

    case "axe":
      return (
        <g>
          {/* Khuôn mặt chibi tròn */}
          <path
            d="M40 36 C40 22 49 15 61 15 C74 15 81 24 81 38 C81 51 73 58 60 58 C47 58 40 50 40 36 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="2"
          />
          {/* Khăn bịt nửa mặt dưới màu nâu xám (giống video gốc) */}
          <path
            d="M43 45 Q62 49 80 45 C79 54 72 58 60 58 C49 58 44 53 43 45 Z"
            fill="#9E917E"
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M48 51 Q62 54 76 51" fill="none" stroke="#6E6354" strokeWidth="1.2" opacity="0.7" />
          {/* Hai tai gấu tròn trên mũ lông */}
          <circle cx="46" cy="17" r="6.5" fill={`url(#${uid}-fur)`} stroke={INK} strokeWidth="1.9" />
          <circle cx="46.5" cy="17.5" r="2.8" fill="#8C6D59" />
          <circle cx="71" cy="16.5" r="6.2" fill={`url(#${uid}-fur)`} stroke={INK} strokeWidth="1.9" />
          <circle cx="71" cy="17" r="2.5" fill="#8C6D59" />
          {/* Mũ trùm đầu gấu nâu xù (chi tiết đặc trưng trong video!) */}
          <path
            d="M38 35 C37 19 46 12 60 12 C74 12 83 20 82 34 C76 37 68 35 61 36 C53 36 45 38 38 35 Z"
            fill={`url(#${uid}-fur)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Mắt & mũi nhỏ của mũ gấu */}
          <circle cx="57" cy="25" r="1.7" fill="#1C1917" />
          <circle cx="72" cy="25" r="1.6" fill="#1C1917" />
          <ellipse cx="65" cy="28" rx="4.2" ry="2.7" fill="#2A1E17" />
          <circle cx="66" cy="27.2" r="0.8" fill="#A8A29E" opacity="0.6" />
          {/* Tóc mai sáng ló dưới mũ */}
          <path d="M40 35 L46 43 L50 36 Z" fill="#D6C7B2" stroke={INK} strokeWidth="1.3" />
          {eyes}
        </g>
      );

    case "assassin":
      return (
        <g>
          {/* Đỉnh mũ trùm rủ nhẹ ra sau */}
          <path
            d="M41 25 C34 25 29 29 28 34 C33 35 38 36 42 38 Z"
            fill="#155E32"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Khối mũ trùm xanh ngọc bo tròn mềm mại */}
          <path
            d="M37 40 C36 21 46 11 60 11 C74 11 82 22 82 39 C82 51 74 58 60 58 C45 58 38 51 37 40 Z"
            fill={`url(#${uid}-green)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Bóng sáng trên đỉnh mũ */}
          <path d="M45 22 C52 15 62 14 70 18" fill="none" stroke="#4ADE80" strokeWidth="2.8" strokeLinecap="round" opacity="0.45" />
          {/* Viền trong tối tạo chiều sâu cho khuôn mặt */}
          <path
            d="M52 29 C63 26 77 30 80 41 C79 51 71 56 61 56 C52 55 48 45 52 29 Z"
            fill="#0F3E22"
          />
          {/* Khuôn mặt 3/4 ấm bên trong mũ */}
          <path
            d="M54 32 C64 29 77 33 79 42 C78 51 71 55 62 55 C54 54 51 45 54 32 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="1.7"
          />
          {/* Lọn tóc nâu rủ bên trán */}
          <path d="M54 33 C59 31 66 31 73 34 L67 37 L61 34 L56 38 Z" fill="#3B2A20" />
          {eyes}
        </g>
      );

    case "mage":
      return (
        <g>
          {/* Khuôn mặt dưới vành nón */}
          <path
            d="M42 40 C42 29 50 24 61 24 C73 24 80 30 80 42 C80 53 72 58 60 58 C49 58 42 52 42 40 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="1.9"
          />
          {/* Tóc đen mái chéo */}
          <path
            d="M42 39 C43 30 51 26 62 27 C72 27 78 32 79 38 C74 35 70 35 67 39 L63 34 L55 40 L51 35 L46 42 Z"
            fill="#27272A"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {eyes}
          {/* Vành nón phù thủy rộng hơi lượn sóng */}
          <path
            d="M27 33 C37 25 82 24 94 31 C87 38 66 40 48 39 C36 39 29 37 27 33 Z"
            fill="#2E284D"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M28 32 C40 24 80 23 93 30"
            fill="none"
            stroke="#6D65A3"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Chóp nón phù thủy hơi uốn mềm */}
          <path
            d="M43 30 C45 19 52 10 59 5 C65 11 71 20 77 29 C67 32 53 32 43 30 Z"
            fill={`url(#${uid}-purple)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Dải băng cam-vàng + khóa kim loại (y hệt video gốc!) */}
          <path
            d="M44 26 Q60 30 76 26 L77 30 Q60 34 43 30 Z"
            fill="#EA580C"
            stroke={INK}
            strokeWidth="1.5"
          />
          <rect x="61" y="26.2" width="6.5" height="5.2" rx="1" fill="#FACC15" stroke={INK} strokeWidth="1.3" />
        </g>
      );
  }
}

/** Cánh tay cầm vũ khí chĩa sẵn tư thế chiến đấu (xoay linh hoạt khi attack). */
export function HeroWeaponArm({ heroId, uid }: { heroId: HeroId; uid: string }) {
  switch (heroId) {
    case "knight":
      return (
        <g>
          {/* Thanh trường kiếm chĩa ngang hơi chếch lên (giống Kỵ sĩ trong crop_step_17_shot_11) */}
          <g transform="translate(72, 74) rotate(-8)">
            <rect x="-10" y="-2.8" width="11" height="5.6" rx="2" fill="#6B3F23" stroke={INK} strokeWidth="1.6" />
            <circle cx="-11" cy="0" r="3" fill="#CBD5E1" stroke={INK} strokeWidth="1.4" />
            <rect x="0" y="-8.5" width="4.5" height="17" rx="2" fill="#9CA3AF" stroke={INK} strokeWidth="1.7" />
            <path
              d="M4.5 -5.5 L35 -4.2 L44 0 L35 4.2 L4.5 5.5 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <line x1="6" y1="0" x2="35" y2="0" stroke="#64748B" strokeWidth="1.2" />
            <line x1="7" y1="-2.4" x2="32" y2="-1.8" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
          </g>
          {/* Găng giáp */}
          <circle cx="69" cy="74" r="5.2" fill={`url(#${uid}-steel)`} stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "axe":
      return (
        <g>
          <g transform="translate(72, 73) rotate(14)">
            <rect x="-3" y="-34" width="6" height="48" rx="2.5" fill="#784421" stroke={INK} strokeWidth="1.8" />
            {/* Lưỡi rìu to có vết mẻ nhẹ */}
            <path
              d="M3 -31 C16 -38 24 -27 23 -15 C20 -8 10 -9 3 -15 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path d="M16 -30 C20 -24 20 -17 17 -12" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.7" />
            <path
              d="M-3 -29 C-11 -32 -15 -24 -13 -16 C-10 -12 -6 -13 -3 -17 Z"
              fill="#7C8792"
              stroke={INK}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="70" cy="73" r="5.2" fill="#7C3F2C" stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "assassin":
      return (
        <g>
          {/* Đoản kiếm rộng sáng chĩa thẳng về phía đối thủ (y hệt Sát thủ trong video) */}
          <g transform="translate(71, 74) rotate(-2)">
            <rect x="-8" y="-2.5" width="9" height="5" rx="1.8" fill="#4A3525" stroke={INK} strokeWidth="1.5" />
            <rect x="0.5" y="-6.5" width="3.8" height="13" rx="1.4" fill="#64748B" stroke={INK} strokeWidth="1.5" />
            <path
              d="M4.3 -4.5 L27 -3.5 L35 0.5 L26 4.5 L4.3 4.5 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="6" y1="-1.8" x2="26" y2="-1.4" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.75" />
          </g>
          <circle cx="68" cy="74" r="4.9" fill="#1E7B43" stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "mage":
      return (
        <g>
          {/* Bình / tinh cầu phép xanh lục phát sáng + quyền trượng */}
          <g transform="translate(72, 72) rotate(12)">
            <rect x="-2.4" y="-30" width="4.8" height="46" rx="2" fill="#6B4423" stroke={INK} strokeWidth="1.7" />
            <circle cx="0" cy="-35" r="11" fill="#84CC16" opacity="0.28" />
            <circle cx="0" cy="-35" r="7.5" fill={`url(#${uid}-orb)`} stroke={INK} strokeWidth="1.7" />
            <circle cx="-2.4" cy="-37.5" r="2.1" fill="#FFFFFF" opacity="0.85" />
          </g>
          <circle cx="69" cy="73" r="4.8" fill={`url(#${uid}-skin)`} stroke={INK} strokeWidth="1.7" />
        </g>
      );
  }
}
