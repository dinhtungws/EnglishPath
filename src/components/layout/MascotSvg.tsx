/** Mascot riêng của EnglishPath (cú mèo đeo kính học tiếng Anh) — SVG gốc nhẹ, sắc nét. */
export function MascotSvg({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <circle cx="40" cy="44" r="30" fill="#F59E0B" stroke="#18181B" strokeWidth="3.5" />
      <path d="M16 26 L24 14 L32 24 Z" fill="#F59E0B" stroke="#18181B" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M64 26 L56 14 L48 24 Z" fill="#F59E0B" stroke="#18181B" strokeWidth="3.2" strokeLinejoin="round" />
      <ellipse cx="40" cy="57" rx="18" ry="13" fill="#FEF3C7" stroke="#18181B" strokeWidth="2.5" />
      <circle cx="29" cy="39" r="9.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
      <circle cx="51" cy="39" r="9.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
      <line x1="38.5" y1="39" x2="41.5" y2="39" stroke="#18181B" strokeWidth="3" />
      <circle cx="30" cy="39" r="3.5" fill="#18181B" />
      <circle cx="52" cy="39" r="3.5" fill="#18181B" />
      <circle cx="31.5" cy="37.5" r="1.2" fill="#FFFFFF" />
      <circle cx="53.5" cy="37.5" r="1.2" fill="#FFFFFF" />
      <path d="M36 47 L44 47 L40 53 Z" fill="#DC2626" stroke="#18181B" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
