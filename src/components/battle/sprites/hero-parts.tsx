"use client";

import type { HeroId } from "../types";

const INK = "#231F20";

/**
 * Gradient cel-shading 2-3 lớp chuẩn anime 2D bám sát từng nhân vật trong video mẫu:
 * - Kỵ sĩ: mũ giáp bạc tròn có gân dọc, áo choàng đỏ tươi bay rộng, viền đai đỏ, trường kiếm chĩa ngang.
 * - Chiến binh rìu: mũ lông đầu gấu nâu có 2 tai tròn + mặt gấu, khăn bịt mặt xám, áo xanh xám viền đỏ + rìu chiến.
 * - Sát thủ: mũ trùm xanh lá tươi đậm, khăn quàng & viền đỏ đặc trưng, đoản kiếm sáng, dáng lao thấp.
 * - Pháp sư: nón phù thủy tím chóp cong + dải băng cam sáng, áo chùng tím-mận, trượng gỗ cầm ngang gắn cầu cầu vồng.
 */
export function FighterDefs({ uid }: { uid: string }) {
  return (
    <defs>
      {/* Da mặt ấm mịn */}
      <linearGradient id={`${uid}-skin`} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
        <stop offset="0%" stopColor="#FFE6CA" />
        <stop offset="65%" stopColor="#F4C59D" />
        <stop offset="100%" stopColor="#D79E74" />
      </linearGradient>

      {/* Thép giáp Kỵ sĩ */}
      <linearGradient id={`${uid}-steel`} x1="0.12" y1="0.04" x2="0.88" y2="0.96">
        <stop offset="0%" stopColor="#D5DCE2" />
        <stop offset="46%" stopColor="#939DA7" />
        <stop offset="100%" stopColor="#5C6670" />
      </linearGradient>

      {/* Lưỡi vũ khí kim loại */}
      <linearGradient id={`${uid}-blade`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="52%" stopColor="#BDC7D1" />
        <stop offset="100%" stopColor="#77828E" />
      </linearGradient>

      {/* Áo choàng đỏ tươi Kỵ sĩ */}
      <linearGradient id={`${uid}-red`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stopColor="#E12D2D" />
        <stop offset="58%" stopColor="#BE1E24" />
        <stop offset="100%" stopColor="#7F131A" />
      </linearGradient>

      {/* Mũ lông gấu nâu Chiến binh rìu */}
      <linearGradient id={`${uid}-fur`} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor="#6D5A4C" />
        <stop offset="55%" stopColor="#4F3F35" />
        <stop offset="100%" stopColor="#352922" />
      </linearGradient>

      {/* Áo chẽn xanh xám Chiến binh rìu */}
      <linearGradient id={`${uid}-navy`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#526F82" />
        <stop offset="100%" stopColor="#304452" />
      </linearGradient>

      {/* Mũ & áo choàng xanh ngọc lục Sát thủ */}
      <linearGradient id={`${uid}-green`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
        <stop offset="0%" stopColor="#2FA95E" />
        <stop offset="55%" stopColor="#1D8346" />
        <stop offset="100%" stopColor="#11552D" />
      </linearGradient>

      {/* Mũ & áo chùng tím Pháp sư */}
      <linearGradient id={`${uid}-purple`} x1="0.18" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor="#655C99" />
        <stop offset="55%" stopColor="#433B6E" />
        <stop offset="100%" stopColor="#272145" />
      </linearGradient>

      {/* Tinh cầu phép đa sắc xanh-vàng-lam của Pháp sư (y hệt frame video step_115_shot_4) */}
      <radialGradient id={`${uid}-orb`} cx="35%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="32%" stopColor="#86EFAC" />
        <stop offset="68%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#4F46E5" />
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
          {/* Áo choàng đỏ đậm rộng, phất mạnh sau lưng Kỵ sĩ như video gốc */}
          <path
            d="M47 57 C36 66 28 80 26 93 C33 96 41 94 45 90 C48 93 53 92 55 87 L56 60 Z"
            fill={`url(#${uid}-red)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M43 63 C37 74 34 83 33 91" fill="none" stroke="#7F1D1D" strokeWidth="1.4" opacity="0.7" />
          <path d="M48 64 C44 74 42 82 42 88" fill="none" stroke="#F87171" strokeWidth="1.1" opacity="0.45" />
        </g>
      );
    case "assassin":
      return (
        <g>
          <path
            d="M48 56 C37 64 29 78 27 92 C33 94 38 91 42 87 C45 92 50 91 53 86 L57 60 Z"
            fill={`url(#${uid}-green)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M44 62 C38 73 35 82 34 89" fill="none" stroke="#0D3B1F" strokeWidth="1.3" opacity="0.7" />
        </g>
      );
    case "mage":
      return (
        <path
          d="M47 59 C38 69 33 80 32 92 C40 95 49 93 55 88 L56 61 Z"
          fill="#76244C"
          stroke={INK}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case "axe":
      return (
        <path
          d="M47 59 C39 68 34 79 34 90 C41 92 48 90 53 85 L55 61 Z"
          fill="#5B3F31"
          stroke={INK}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      );
  }
}

/** Hai chân ngắn có ủng bo tròn cel-shaded bám baseline y = 98.5. */
export function HeroLeg({ heroId, x, dark }: { heroId: HeroId; x: number; dark?: boolean }) {
  const palette: Record<HeroId, { top: string; boot: string }> = {
    knight: { top: dark ? "#4A525C" : "#68727E", boot: dark ? "#535C66" : "#828D99" },
    axe: { top: dark ? "#49443F" : "#615A53", boot: dark ? "#4B3427" : "#684936" },
    assassin: { top: dark ? "#382F29" : "#4E4139", boot: dark ? "#7A4728" : "#A25F37" },
    mage: { top: dark ? "#2C2545" : "#3E3560", boot: dark ? "#5A243B" : "#7A314E" },
  };
  const c = palette[heroId];

  return (
    <g>
      <rect x={x} y="82" width="11" height="9" rx="3.5" fill={c.top} stroke={INK} strokeWidth="1.8" />
      <path
        d={`M${x} 89 H${x + 11} L${x + 14} 95 C${x + 14} 97.5 ${x + 11} 98.5 ${x + 6} 98.5 H${x + 2} C${x} 98.5 ${x - 0.5} 97 ${x} 95 Z`}
        fill={c.boot}
        stroke={INK}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d={`M${x + 2} 91 H${x + 9}`} stroke="#FFFFFF" strokeWidth="1.1" opacity="0.32" strokeLinecap="round" />
    </g>
  );
}

/** Thân áo/giáp 3/4 chi tiết bám sát các frame HD trong video. */
export function HeroTorso({ heroId, uid }: { heroId: HeroId; uid: string }) {
  switch (heroId) {
    case "knight":
      return (
        <g>
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 68 87 60 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M51 58 C57 57 65 57 70 59" stroke="#EEF2F6" strokeWidth="2.1" strokeLinecap="round" opacity="0.7" />
          {/* Huy hiệu & viền đỏ đặc trưng quanh eo giáp (thấy rõ ở frame K.O. step_400) */}
          <circle cx="57" cy="66.5" r="3.4" fill="#DC2626" stroke={INK} strokeWidth="1.3" />
          <path d="M45 73 Q60 76 75 73 L75 76.5 Q60 79.5 45 76.5 Z" fill="#C92A2A" stroke={INK} strokeWidth="1.3" />
          <path d="M45 76.5 Q60 79.5 75 76.5 L75 81 Q60 84 45 81 Z" fill="#464E56" stroke={INK} strokeWidth="1.5" />
          <rect x="61" y="76" width="6" height="5" rx="1" fill="#E2E8F0" stroke={INK} strokeWidth="1.2" />
          <path
            d="M42 62 C41 56 47 53 53 56 C55 60 51 66 44 66 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="1.8"
          />
        </g>
      );

    case "axe":
      return (
        <g>
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 67 87 59 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-navy)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Cổ áo & vai viền đỏ nâu (thấy rõ ở step_59_shot_5) */}
          <path d="M46 57 Q60 63 74 58 L74 63 Q60 68 46 62 Z" fill="#B83B32" stroke={INK} strokeWidth="1.4" />
          {/* Dải viền lông kem quanh bụng */}
          <path d="M44 73 Q60 76 76 73 L76 78 Q60 81 44 78 Z" fill="#EDE8DF" stroke={INK} strokeWidth="1.4" />
          {/* Dây da chéo nâu */}
          <path d="M49 56 L72 79" stroke="#854D2E" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M49 56 L72 79" stroke={INK} strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          {/* Đai nâu + khóa đồng tròn */}
          <path d="M45 76.5 Q60 79.5 75 76.5 L75 81.5 Q60 84.5 45 81.5 Z" fill="#713F26" stroke={INK} strokeWidth="1.5" />
          <circle cx="63" cy="79.5" r="4" fill="#B45309" stroke={INK} strokeWidth="1.4" />
          <circle cx="63" cy="79.5" r="1.6" fill="#FDE68A" />
          <path d="M42 62 C42 56 48 54 54 57 C55 62 50 67 44 67 Z" fill="#8C3B2B" stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "assassin":
      return (
        <g>
          <path
            d="M44 59 C44 55 51 54 61 54 C71 54 76 56 76 62 L75 83 C75 86 67 87 59 87 C51 87 45 85 45 82 Z"
            fill={`url(#${uid}-green)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Khăn quàng & viền đỏ đặc trưng trên ngực/eo Sát thủ (y hệt banner step_85 & step_400) */}
          <path
            d="M44 56 Q60 65 76 57 L75 64 Q60 71 45 63 Z"
            fill="#C93B2B"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M65 62 L70 72 L63 70 Z" fill="#B91C1C" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Dây da chéo + đai nâu đỏ */}
          <path d="M47 62 L56 77" stroke="#9A5B32" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M45 75 Q60 78 75 75 L75 80.5 Q60 83.5 45 80.5 Z" fill="#6E4427" stroke={INK} strokeWidth="1.6" />
          <rect x="60.5" y="75.5" width="5.8" height="5" rx="1" fill="#FDE68A" stroke={INK} strokeWidth="1.2" />
          <rect x="50.5" y="75" width="6" height="6" rx="1.2" fill="#8C5630" stroke={INK} strokeWidth="1.2" />
        </g>
      );

    case "mage":
      return (
        <g>
          {/* Áo chùng tím xòe có viền mận đỏ & tay áo trắng (step_115_shot_4) */}
          <path
            d="M45 59 C45 55 52 54 60 54 C69 54 75 56 75 61 L78 85 C70 89 50 89 42 85 Z"
            fill={`url(#${uid}-purple)`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Tà áo lót đỏ mận ở giữa */}
          <path d="M55 72 L65 72 L68 87 L52 87 Z" fill="#83254F" stroke={INK} strokeWidth="1.3" />
          {/* Cổ áo xếp tầng */}
          <path
            d="M44 61 Q60 68 76 61 L74 55 Q60 60 46 55 Z"
            fill="#5C538B"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Hàng khuy vàng & đai cam-vàng */}
          <circle cx="60" cy="68.5" r="1.7" fill="#FCD34D" />
          <path d="M44 76 Q60 79.5 76 76" fill="none" stroke="#EA6A1F" strokeWidth="2.8" />
          <rect x="57" y="74.8" width="6" height="4.8" rx="1" fill="#FACC15" stroke={INK} strokeWidth="1.2" />
        </g>
      );
  }
}

/** Đầu chibi 3/4 tròn mềm có cel-shading, ánh sáng & chi tiết y hệt video gốc. */
export function HeroHead({ heroId, isKo, uid }: { heroId: HeroId; isKo: boolean; uid: string }) {
  const eyes = isKo ? (
    <g stroke={INK} strokeWidth="2.1" strokeLinecap="round">
      <path d="M58 40 L63 45 M63 40 L58 45" />
      <path d="M70 40 L75 45 M75 40 L70 45" />
    </g>
  ) : (
    <g>
      <ellipse cx="61.5" cy="42.5" rx="2.6" ry="3.4" fill={INK} />
      <ellipse cx="73" cy="42" rx="2.2" ry="3.1" fill={INK} />
      <circle cx="62.4" cy="41.1" r="1" fill="#FFFFFF" />
      <circle cx="73.6" cy="40.8" r="0.85" fill="#FFFFFF" />
      <ellipse cx="56.5" cy="46.2" rx="2.7" ry="1.35" fill="#E88B72" opacity="0.48" />
    </g>
  );

  switch (heroId) {
    case "knight":
      return (
        <g>
          <path
            d="M38 38 C36 20 46 11 60 11 C74 11 82 20 82 36 C82 49 74 58 60 58 C45 58 38 50 38 38 Z"
            fill={`url(#${uid}-steel)`}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M44 25 C49 16 61 14 70 18"
            fill="none"
            stroke="#EEF2F6"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path d="M62 14 C64 20 65 26 65 32" fill="none" stroke="#4B5563" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M69 16 C72 21 73 27 73 32" fill="none" stroke="#4B5563" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M55 15 C56 21 56 26 56 32" fill="none" stroke="#4B5563" strokeWidth="1.4" strokeLinecap="round" />
          {/* Chùm lông vũ đỏ hoàng gia Anh trên đỉnh mũ giáp */}
          <path
            d="M54 12 C45 4 32 7 28 18 C36 16 44 17 50 20 C53 18 57 16 62 15 Z"
            fill="#DC2626"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="52" y="12" width="13" height="4" rx="1.5" fill="#F59E0B" stroke={INK} strokeWidth="1.4" />
          <path
            d="M49 36 C56 34 71 34 80 37 L79 47 C70 49 56 49 49 46 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M44 35 C55 30 71 30 83 35 C81 38 76 38 71 37 C62 35 52 36 44 37 Z"
            fill="#F59E0B"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M43 49 Q62 54 79 49" fill="none" stroke="#4B5563" strokeWidth="1.5" />
          {eyes}
        </g>
      );

    case "axe":
      return (
        <g>
          <path
            d="M40 36 C40 22 49 15 61 15 C74 15 81 24 81 38 C81 51 73 58 60 58 C47 58 40 50 40 36 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="2.1"
          />
          {/* Râu đỏ Bắc Âu gọn gàng vùng cằm */}
          <path
            d="M43 47 Q62 51 80 47 C79 55 72 58 60 58 C49 58 44 54 43 47 Z"
            fill="#9A4A24"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Đôi sừng Viking màu ngà đặc trưng Bắc Âu */}
          <path
            d="M43 26 C31 22 27 12 31 5 C35 12 39 17 48 19 Z"
            fill="#FEF9E7"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M78 26 C89 22 93 12 89 5 C85 12 81 17 72 19 Z"
            fill="#FEF9E7"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Mũ sắt Bắc Âu viền vàng đồng */}
          <path
            d="M38 35 C38 19 47 12 60 12 C73 12 82 20 82 34 Z"
            fill="#64748B"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M38 32 Q60 35 82 32 L82 36 Q60 39 38 36 Z" fill="#D97706" stroke={INK} strokeWidth="1.6" />
          {eyes}
        </g>
      );

    case "assassin":
      return (
        <g>
          <path
            d="M42 40 C42 29 50 24 61 24 C73 24 80 30 80 42 C80 53 72 58 60 58 C49 58 42 52 42 40 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="2"
          />
          <path
            d="M42 39 C43 31 51 27 61 28 C71 28 77 33 78 38 C72 35 66 36 58 37 L50 40 Z"
            fill="#452B1A"
            stroke={INK}
            strokeWidth="1.4"
          />
          {eyes}
          {/* Lông vũ trắng Ngự Lâm Quân uốn cong phía sau mũ */}
          <path
            d="M46 19 C33 10 21 15 19 25 C28 24 37 25 45 27 Z"
            fill="#F8FAFC"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Mũ Cavalier Ngự Lâm Quân xanh hoàng gia vành rộng + đai đỏ */}
          <path
            d="M27 33 C39 24 81 24 93 31 C85 38 66 39 48 38 C36 38 30 36 27 33 Z"
            fill="#1E3A8A"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M42 30 L45 14 Q60 11 75 14 L78 30 Q60 33 42 30 Z"
            fill="#1D4ED8"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M43 25 Q60 28 77 25 L78 30 Q60 33 42 30 Z" fill="#DC2626" stroke={INK} strokeWidth="1.5" />
        </g>
      );

    case "mage":
      return (
        <g>
          <path
            d="M42 40 C42 29 50 24 61 24 C73 24 80 30 80 42 C80 53 72 58 60 58 C49 58 42 52 42 40 Z"
            fill={`url(#${uid}-skin)`}
            stroke={INK}
            strokeWidth="2"
          />
          <path
            d="M42 39 C43 30 51 26 62 27 C72 27 78 32 79 38 C74 35 70 35 67 39 L63 34 L55 40 L51 35 L46 42 Z"
            fill="#312E81"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {eyes}
          {/* Vành nón phù thủy Oxford xanh đêm */}
          <path
            d="M24 33 C36 24 84 23 96 31 C88 38 66 40 47 39 C34 39 27 37 24 33 Z"
            fill="#1E1B4B"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M42 30 C44 19 52 9 59 4 C66 11 72 20 78 29 C67 32 53 32 42 30 Z"
            fill="#312E81"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Dải băng vàng hoàng gia + ngôi sao Oxford */}
          <path d="M43 25.8 Q60 30 77 25.8 L78 30 Q60 34 42 30 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.6" />
          <rect x="61" y="26.2" width="6.5" height="5.2" rx="1" fill="#DC2626" stroke={INK} strokeWidth="1.3" />
          <circle cx="58" cy="16" r="2.2" fill="#FEF08A" />
        </g>
      );
  }
}

/** Cánh tay cầm vũ khí chĩa ngang/sẵn sàng đúng tư thế trong từng frame video. */
export function HeroWeaponArm({ heroId, uid }: { heroId: HeroId; uid: string }) {
  switch (heroId) {
    case "knight":
      return (
        <g>
          {/* Thanh trường kiếm chĩa ngang rộng (y hệt step_59_shot_5 & step_443_media_4) */}
          <g transform="translate(72, 74) rotate(-6)">
            <rect x="-10" y="-2.8" width="11" height="5.6" rx="2" fill="#6B3F23" stroke={INK} strokeWidth="1.6" />
            <circle cx="-11" cy="0" r="3" fill="#CBD5E1" stroke={INK} strokeWidth="1.4" />
            <rect x="0" y="-9" width="4.8" height="18" rx="2" fill="#9CA3AF" stroke={INK} strokeWidth="1.8" />
            <path
              d="M4.8 -6 L37 -4.6 L47 0 L37 4.6 L4.8 6 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="6.5" y1="0" x2="38" y2="0" stroke="#64748B" strokeWidth="1.3" />
            <line x1="7.5" y1="-2.6" x2="34" y2="-2" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.78" />
          </g>
          <circle cx="69" cy="74" r="5.3" fill={`url(#${uid}-steel)`} stroke={INK} strokeWidth="1.9" />
        </g>
      );

    case "axe":
      return (
        <g>
          {/* Rìu chiến lưỡi xám rộng chĩa về trước (y hệt step_59_shot_5) */}
          <g transform="translate(73, 73) rotate(12)">
            <rect x="-3" y="-34" width="6" height="48" rx="2.5" fill="#784421" stroke={INK} strokeWidth="1.9" />
            <path
              d="M3 -32 C17 -39 25 -27 24 -14 C21 -7 10 -8 3 -15 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M17 -30 C21 -24 21 -16 18 -11" fill="none" stroke="#FFFFFF" strokeWidth="1.7" opacity="0.75" />
            <path
              d="M-3 -29 C-11 -32 -15 -24 -13 -16 C-10 -12 -6 -13 -3 -17 Z"
              fill="#7C8792"
              stroke={INK}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="70" cy="73" r="5.3" fill="#8C3B2B" stroke={INK} strokeWidth="1.9" />
        </g>
      );

    case "assassin":
      return (
        <g>
          <g transform="translate(71, 74) rotate(-3)">
            <rect x="-8" y="-2.5" width="9" height="5" rx="1.8" fill="#4A3525" stroke={INK} strokeWidth="1.5" />
            <rect x="0.5" y="-6.8" width="4" height="13.6" rx="1.4" fill="#64748B" stroke={INK} strokeWidth="1.6" />
            <path
              d="M4.5 -4.8 L28 -3.6 L37 0.5 L27 4.8 L4.5 4.8 Z"
              fill={`url(#${uid}-blade)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <line x1="6.5" y1="-1.9" x2="27" y2="-1.5" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.8" />
          </g>
          <circle cx="68" cy="74" r="5" fill="#1D8346" stroke={INK} strokeWidth="1.9" />
        </g>
      );

    case "mage":
      return (
        <g>
          {/* Trượng gỗ cầm NGANG hướng thẳng về phía đối thủ + cầu tinh thể cầu vồng (y hệt step_115_shot_4 & step_443_media_7!) */}
          <g transform="translate(68, 74) rotate(-2)">
            <rect x="-15" y="-2.6" width="44" height="5.2" rx="2.4" fill="#7C4B27" stroke={INK} strokeWidth="1.8" />
            {/* Khớp kẹp cầu phép */}
            <path
              d="M27 -6.5 C31 -8 34 -4 33 0 C34 4 31 8 27 6.5"
              fill="none"
              stroke="#B45309"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Vầng hào quang phát sáng quanh cầu */}
            <circle cx="37" cy="0" r="13.5" fill="#4ADE80" opacity="0.28" />
            <circle cx="37" cy="0" r="9.2" fill={`url(#${uid}-orb)`} stroke={INK} strokeWidth="1.9" />
            <ellipse cx="34.2" cy="-3.2" rx="2.8" ry="1.8" fill="#FFFFFF" opacity="0.88" transform="rotate(-25 34.2 -3.2)" />
          </g>
          {/* Cổ tay áo trắng + bàn tay cầm trượng */}
          <rect x="61" y="69.5" width="7" height="8.5" rx="2.5" fill="#F8FAFC" stroke={INK} strokeWidth="1.5" />
          <circle cx="69" cy="74" r="4.8" fill={`url(#${uid}-skin)`} stroke={INK} strokeWidth="1.8" />
        </g>
      );
  }
}
