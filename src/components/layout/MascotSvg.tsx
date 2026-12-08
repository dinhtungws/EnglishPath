import { cn } from "@/lib/utils";

interface MascotSvgProps {
  className?: string;
  float?: boolean;
}

/**
 * Logo mascot EnglishPath: chú gấu hổ phách phong cách vector tròn đáng yêu (cảm hứng Duolingo).
 * Giữ nguyên bảng màu thương hiệu: #F59E0B (vàng hổ phách), #FEF3C7 (kem), #FFFFFF, #18181B, #DC2626.
 */
export function MascotSvg({ className = "h-16 w-16", float = false }: MascotSvgProps) {
  return (
    <svg viewBox="0 0 80 80" className={cn(float && "mascot-float", className)} aria-hidden="true">
      {/* Tai gấu tròn hai bên */}
      <g>
        <circle cx="19.5" cy="21.5" r="12" fill="#F59E0B" stroke="#18181B" strokeWidth="3.3" />
        <circle cx="20.2" cy="22.2" r="6.3" fill="#FEF3C7" stroke="#18181B" strokeWidth="2.1" />
        <path
          d="M16.2 24.8 Q20.2 21.6 24.2 24.4"
          fill="none"
          stroke="#D97706"
          strokeWidth="1.7"
          strokeLinecap="round"
        />

        <circle cx="60.5" cy="21.5" r="12" fill="#F59E0B" stroke="#18181B" strokeWidth="3.3" />
        <circle cx="59.8" cy="22.2" r="6.3" fill="#FEF3C7" stroke="#18181B" strokeWidth="2.1" />
        <path
          d="M55.8 24.4 Q59.8 21.6 63.8 24.8"
          fill="none"
          stroke="#D97706"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </g>

      {/* Đầu gấu bầu bĩnh kiểu squircle thân thiện */}
      <path
        d="M11.5 44.5 C11.5 23.8, 22.8 14.8, 40 14.8 C57.2 14.8, 68.5 23.8, 68.5 44.5 C68.5 62.6, 56.8 72.2, 40 72.2 C23.2 72.2, 11.5 62.6, 11.5 44.5 Z"
        fill="#F59E0B"
        stroke="#18181B"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />

      {/* Chỏm lông nhỏ tinh nghịch trên đỉnh đầu */}
      <path
        d="M34.2 15.8 C34.8 10.6, 39.2 9.4, 41.2 13.4 C43.2 10.2, 46.8 11.5, 45.8 15.8 Z"
        fill="#F59E0B"
        stroke="#18181B"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M35.2 16.5 L44.8 16.5" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />

      {/* Bóng đổ phẳng phía cằm (tạo chiều sâu kiểu flat mascot) */}
      <path
        d="M14.6 52.5 C19.5 64.5, 29.2 69.8, 40 69.8 C50.8 69.8, 60.5 64.5, 65.4 52.5 C63.2 64.8, 53.4 70.6, 40 70.6 C26.6 70.6, 16.8 64.8, 14.6 52.5 Z"
        fill="#D97706"
      />

      {/* Vùng mặt sáng liền đôi đặc trưng (cảm hứng Duolingo) */}
      <g fill="#FBBF24">
        <ellipse cx="27.8" cy="40.5" rx="13.4" ry="14.2" />
        <ellipse cx="52.2" cy="40.5" rx="13.4" ry="14.2" />
        <ellipse cx="40" cy="49.5" rx="20.5" ry="14.5" />
      </g>

      {/* Điểm sáng nhẹ trên trán */}
      <path
        d="M27.5 22.8 Q31.5 20.6 35.5 21.6"
        fill="none"
        stroke="#FEF3C7"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Lông mày cong vui vẻ */}
      <path
        d="M21.2 26.8 Q27.5 22.4 33.4 26.2"
        fill="none"
        stroke="#18181B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M46.6 26.2 Q52.5 22.4 58.8 26.8"
        fill="none"
        stroke="#18181B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Đôi mắt oval to long lanh */}
      <ellipse cx="27.6" cy="40.2" rx="9.8" ry="11.2" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.8" />
      <ellipse cx="52.4" cy="40.2" rx="9.8" ry="11.2" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.8" />

      {/* Con ngươi & tia sáng (có animation chớp mắt .mascot-eyes) */}
      <g className="mascot-eyes">
        <ellipse cx="29.3" cy="40.8" rx="5.3" ry="6.2" fill="#18181B" />
        <ellipse cx="50.7" cy="40.8" rx="5.3" ry="6.2" fill="#18181B" />
        <circle cx="27.4" cy="37.8" r="2.2" fill="#FFFFFF" />
        <circle cx="48.8" cy="37.8" r="2.2" fill="#FFFFFF" />
        <circle cx="31.2" cy="43.1" r="0.95" fill="#FFFFFF" />
        <circle cx="52.6" cy="43.1" r="0.95" fill="#FFFFFF" />
      </g>

      {/* Nếp má cười nhẹ đẩy dưới mắt (che kín mép đáy tròng trắng) */}
      <path d="M16.5 49.4 Q24.4 45.6 32.5 49.6 L32.5 54.5 L16.5 54.5 Z" fill="#FBBF24" />
      <path
        d="M17.2 49.4 Q24.4 45.8 31.4 49.5"
        fill="none"
        stroke="#18181B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M47.5 49.6 Q55.6 45.6 63.5 49.4 L63.5 54.5 L47.5 54.5 Z" fill="#FBBF24" />
      <path
        d="M48.6 49.5 Q55.6 45.8 62.8 49.4"
        fill="none"
        stroke="#18181B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Má hồng ấm (tông đỏ thương hiệu #DC2626 dịu nhẹ) */}
      <ellipse cx="18.2" cy="53.5" rx="4.2" ry="2.4" fill="#DC2626" opacity="0.28" />
      <ellipse cx="61.8" cy="53.5" rx="4.2" ry="2.4" fill="#DC2626" opacity="0.28" />

      {/* Mõm gấu màu kem mềm mại */}
      <ellipse cx="40" cy="55" rx="14.5" ry="11.2" fill="#FEF3C7" stroke="#18181B" strokeWidth="2.6" />

      {/* Miệng cười rạng rỡ + lưỡi đỏ #DC2626 nằm gọn trong khuôn miệng */}
      <path
        d="M33.2 56.2 Q40 67.2 46.8 56.2 Q43.4 58.1 40 56.3 Q36.6 58.1 33.2 56.2 Z"
        fill="#7F1D1D"
        stroke="#18181B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M36.1 59.1 Q40 57.1 43.9 59.1 Q40 63.2 36.1 59.1 Z"
        fill="#DC2626"
      />
      <line x1="40" y1="52.6" x2="40" y2="56.3" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />

      {/* Mũi gấu tròn bóng */}
      <path
        d="M34.3 48.2 C34.3 46.1, 45.7 46.1, 45.7 48.2 C45.7 51.0, 42.5 53.2, 40 53.2 C37.5 53.2, 34.3 51.0, 34.3 48.2 Z"
        fill="#18181B"
      />
      <ellipse cx="38.1" cy="48.1" rx="1.8" ry="0.9" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}
