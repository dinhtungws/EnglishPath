"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgress } from "@/components/providers/ProgressProvider";
import { BookOpenIcon, BrainIcon, HomeIcon, MapIcon, SwordsIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

/**
 * Thanh điều hướng dưới cùng dành cho điện thoại (Android APK & iPhone PWA):
 * - Giới hạn đúng 5 mục chính theo chuẩn UI/UX Pro Max (bottom nav <= 5).
 * - Vùng chạm >= 48px, hỗ trợ safe-area-inset-bottom và badge số thẻ SRS cần ôn.
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { dueCount } = useProgress();

  const items = [
    { href: "/", label: "Trang chủ", Icon: HomeIcon, exact: true },
    { href: "/roadmap", label: "Lộ trình", Icon: MapIcon },
    { href: "/battle", label: "Đấu trí", Icon: SwordsIcon, accent: true },
    { href: "/review", label: "Ôn tập", Icon: BrainIcon, badge: dueCount > 0 ? dueCount : undefined },
    { href: "/dictionary", label: "Từ điển", Icon: BookOpenIcon },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="Điều hướng nhanh trên điện thoại"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-card/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 pt-1.5">
        {items.map(({ href, label, Icon, exact, accent, badge }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors duration-150",
                active
                  ? accent
                    ? "border-2 border-ink bg-brand text-white shadow-neo-sm"
                    : "border-2 border-ink bg-accent text-zinc-950 shadow-neo-sm"
                  : "border-2 border-transparent text-muted hover:text-ink",
              )}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className="h-5 w-5" />
                {badge ? (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-ink bg-brand px-1 text-[9px] font-bold leading-none text-white">
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              <span className="leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
