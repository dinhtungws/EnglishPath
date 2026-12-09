type BearState = "idle" | "correct" | "wrong";

const LINE = "#5B4538";

/** Gấu Nâu Chibi 2.5D (linh vật EnglishPath) đeo nơ đỏ, mắt long lanh, má hồng */
export function BearAsset({ state, className }: { state: BearState; className?: string }) {
  return (
    <svg viewBox="0 0 120 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="brFur" cx="38%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#E6B17E" />
          <stop offset="70%" stopColor="#C6864C" />
          <stop offset="100%" stopColor="#9A5F2D" />
        </radialGradient>
        <radialGradient id="brMuzzle" cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFF7EB" />
          <stop offset="100%" stopColor="#F2D7B6" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="106" rx="34" ry="5" fill="#4A3423" opacity="0.2" />

      {/* Tai tròn */}
      <circle cx="32" cy="26" r="12.5" fill="url(#brFur)" stroke={LINE} strokeWidth="2" />
      <circle cx="88" cy="26" r="12.5" fill="url(#brFur)" stroke={LINE} strokeWidth="2" />
      <circle cx="32" cy="26" r="6" fill="#F2CFA6" />
      <circle cx="88" cy="26" r="6" fill="#F2CFA6" />

      {/* Thân + bụng */}
      <ellipse cx="60" cy="84" rx="30" ry="21" fill="url(#brFur)" stroke={LINE} strokeWidth="2" />
      <ellipse cx="60" cy="87" rx="16" ry="12" fill="url(#brMuzzle)" />
      {/* Chân & tay */}
      <ellipse cx="42" cy="102" rx="11" ry="7" fill="#9A5F2D" stroke={LINE} strokeWidth="1.6" />
      <ellipse cx="78" cy="102" rx="11" ry="7" fill="#9A5F2D" stroke={LINE} strokeWidth="1.6" />
      <ellipse cx="29" cy="80" rx="9.5" ry="14" transform="rotate(26 29 80)" fill="url(#brFur)" stroke={LINE} strokeWidth="1.8" />
      <ellipse cx="91" cy="80" rx="9.5" ry="14" transform="rotate(-26 91 80)" fill="url(#brFur)" stroke={LINE} strokeWidth="1.8" />

      {/* Nơ đỏ kiểu Anh */}
      <path d="M46 68 L60 74 L46 80 Z M74 68 L60 74 L74 80 Z" fill="#DC2626" stroke={LINE} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="60" cy="74" r="4" fill="#EF4444" stroke={LINE} strokeWidth="1.5" />

      {/* Đầu tròn */}
      <ellipse cx="60" cy="48" rx="34" ry="30" fill="url(#brFur)" stroke={LINE} strokeWidth="2.2" />
      <ellipse cx="44" cy="31" rx="11" ry="5" fill="#F8D8B0" opacity="0.45" />
      {/* Mõm kem */}
      <ellipse cx="60" cy="57" rx="17" ry="13" fill="url(#brMuzzle)" />

      {/* Mắt */}
      {state === "correct" ? (
        <>
          <path d="M39 46 Q44 39 49 46" fill="none" stroke="#2B2220" strokeWidth="3" strokeLinecap="round" />
          <path d="M71 46 Q76 39 81 46" fill="none" stroke="#2B2220" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="44" cy="46" r="5.5" fill="#2B2220" />
          <circle cx="45.8" cy="44" r="1.8" fill="#FFFFFF" />
          <circle cx="76" cy="46" r="5.5" fill="#2B2220" />
          <circle cx="77.8" cy="44" r="1.8" fill="#FFFFFF" />
        </>
      )}

      {/* Má hồng */}
      <ellipse cx="32" cy="56" rx="6.5" ry="4" fill="#FB7185" opacity={state === "correct" ? 0.85 : 0.45} />
      <ellipse cx="88" cy="56" rx="6.5" ry="4" fill="#FB7185" opacity={state === "correct" ? 0.85 : 0.45} />

      {/* Mũi + miệng */}
      <ellipse cx="60" cy="54" rx="5.5" ry="3.8" fill="#3B261D" />
      {state === "correct" ? (
        <path d="M51 61 Q60 73 69 61 Q60 65 51 61 Z" fill="#E94F63" stroke="#3B261D" strokeWidth="1.8" strokeLinejoin="round" />
      ) : state === "wrong" ? (
        <path d="M53 65 Q60 59 67 65" fill="none" stroke="#3B261D" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M53 61 Q60 67 67 61" fill="none" stroke="#3B261D" strokeWidth="2.2" strokeLinecap="round" />
      )}

      {state === "wrong" ? <path d="M96 30 Q101 38 96 44 Q91 38 96 30 Z" fill="#7DD3FC" stroke="#3B82A8" strokeWidth="1.2" /> : null}
    </svg>
  );
}

/** Bánh sừng bò (Croissant) vàng giòn 2.5D */
export function CroissantAsset({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="65%" stopColor="#E59A32" />
          <stop offset="100%" stopColor="#B4691E" />
        </linearGradient>
      </defs>
      <path d="M6 26 Q10 8 26 7 Q42 8 46 26 Q38 22 26 23 Q14 22 6 26 Z" fill="url(#crGold)" stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 9 Q16 17 17 22 M34 9 Q36 17 35 22" fill="none" stroke="#9A5318" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="26" cy="13" rx="6" ry="2.5" fill="#FEF3C7" opacity="0.7" />
    </svg>
  );
}

/** Giỏ bánh sừng bò nóng hổi + tách trà kiểu Anh */
export function BasketAsset({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bkWicker" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E9BB78" />
          <stop offset="100%" stopColor="#B67A40" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="90" rx="46" ry="5" fill="#4A3423" opacity="0.2" />
      <path d="M16 54 L24 84 Q60 90 96 84 L104 54 Z" fill="url(#bkWicker)" stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      <rect x="12" y="48" width="96" height="9" rx="4.5" fill="#F3CF94" stroke={LINE} strokeWidth="2" />
      {/* 2 bánh sừng bò trong giỏ */}
      <g transform="translate(18 24) scale(0.95)">
        <CroissantAsset className="h-9 w-12" />
      </g>
      <g transform="translate(54 22) scale(0.95)">
        <CroissantAsset className="h-9 w-12" />
      </g>
      {[42, 62, 82].map((x, i) => (
        <circle key={x} cx={x} cy="20" r={4.5 + (i % 2)} fill="#FFFFFF" opacity="0.82" className="bb-steam" style={{ animationDelay: `${i * 0.55}s` }} />
      ))}
    </svg>
  );
}

/** Đèn đường cổ điển London 2.5D */
export function StreetLampAsset({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 56 96" className={className} aria-hidden="true">
      {lit ? <circle cx="28" cy="34" r="24" fill="#FDE68A" opacity="0.42" /> : null}
      {/* Cột đèn */}
      <rect x="25.5" y="46" width="5" height="46" rx="2" fill="#334155" stroke={LINE} strokeWidth="1.4" />
      <rect x="18" y="88" width="20" height="6" rx="2.5" fill="#1E293B" stroke={LINE} strokeWidth="1.4" />
      {/* Chụp đèn lục giác */}
      <path d="M16 24 L28 13 L40 24 Z" fill="#1E293B" stroke={LINE} strokeWidth="1.6" strokeLinejoin="round" />
      <path
        d="M17 24 L39 24 L35 46 L21 46 Z"
        fill={lit ? "#FEF08A" : "#64748B"}
        stroke={LINE}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {lit ? <ellipse cx="28" cy="35" rx="6" ry="8" fill="#FFFFFF" opacity="0.7" /> : null}
    </svg>
  );
}

/** Bụi hoa Tulip Châu Âu 2.5D nhiều màu */
export function TulipAsset({ height, variant = 0 }: { height: number; variant?: number }) {
  const colors = [
    ["#FB7185", "#E11D48"],
    ["#FBBF24", "#D97706"],
    ["#C084FC", "#9333EA"],
  ][variant % 3];
  const w = height * 0.62;
  return (
    <svg viewBox="0 0 80 130" width={w} height={height} className="overflow-visible" aria-hidden="true">
      <ellipse cx="40" cy="126" rx="22" ry="4" fill="#2F6B3C" opacity="0.22" />
      {/* Lá dài */}
      <path d="M40 124 Q18 96 14 68 Q28 84 40 112 Z" fill="#4ADE80" stroke="#166534" strokeWidth="1.4" />
      <path d="M40 124 Q62 96 66 68 Q52 84 40 112 Z" fill="#22C55E" stroke="#166534" strokeWidth="1.4" />
      {/* Thân */}
      <path d="M40 124 Q38 86 40 46" fill="none" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
      {/* Bông Tulip */}
      <path d="M22 34 Q22 56 40 56 Q58 56 58 34 Q50 40 46 24 Q40 36 34 24 Q30 40 22 34 Z" fill={colors[0]} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      <path d="M30 32 Q40 16 50 32 Q40 46 30 32 Z" fill={colors[1]} opacity="0.55" />
    </svg>
  );
}

/** Đàn Hạc (Celtic Harp) Châu Âu 2.5D với 5 dây vàng */
export function HarpAsset({ vibrate, className }: { vibrate: boolean; className?: string }) {
  const notes = [
    { x: 64, c: "#F59E0B", n: "C" },
    { x: 84, c: "#EF4444", n: "D" },
    { x: 104, c: "#10B981", n: "E" },
    { x: 124, c: "#3B82F6", n: "G" },
    { x: 144, c: "#8B5CF6", n: "A" },
  ];
  return (
    <svg viewBox="0 0 210 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hpGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#D99A26" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <ellipse cx="105" cy="94" rx="76" ry="4.5" fill="#4A3423" opacity="0.2" />
      {/* Khung đàn hạc */}
      <path d="M38 14 Q95 28 164 14 L152 86 L46 86 Z" fill="none" stroke="url(#hpGold)" strokeWidth="9" strokeLinejoin="round" />
      <path d="M38 14 Q95 28 164 14 L152 86 L46 86 Z" fill="none" stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      {/* 5 dây đàn */}
      {notes.map((s, i) => (
        <g key={s.n}>
          <g className={vibrate ? "bb-string" : undefined} style={{ animationDelay: `${i * 45}ms` }}>
            <line x1={s.x} y1="22" x2={s.x} y2="82" stroke={s.c} strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <text x={s.x} y="96" textAnchor="middle" fontSize="9" fontWeight="700" fill={LINE}>
            {s.n}
          </text>
        </g>
      ))}
    </svg>
  );
}
