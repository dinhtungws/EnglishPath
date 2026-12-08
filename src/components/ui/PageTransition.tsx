"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hiệu ứng trượt-hiện nhẹ mỗi khi chuyển trang (App Router). */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="motion-page-enter">
      {children}
    </div>
  );
}
