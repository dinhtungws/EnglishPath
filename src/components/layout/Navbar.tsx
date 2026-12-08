"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { CloseIcon, FlameIcon, MenuIcon, MoonIcon, SunIcon, ZapIcon } from "@/components/ui/Icons";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { SITE_NAME } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";
import { MascotSvg } from "./MascotSvg";

interface NavItem {
  href: string;
  label: string;
  badge?: number;
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { progress, streak, dueCount } = useProgress();
  const { theme, toggleTheme } = useThemePrefs();
  const [menuOpen, setMenuOpen] = useState(false);
  const [xpBump, setXpBump] = useState(false);
  const prevXpRef = useRef<number>(progress.xp);

  useEffect(() => {
    if (progress.xp > prevXpRef.current) {
      setXpBump(true);
      const t = setTimeout(() => setXpBump(false), 450);
      prevXpRef.current = progress.xp;
      return () => clearTimeout(t);
    }
    prevXpRef.current = progress.xp;
  }, [progress.xp]);

  const user = session?.user;
  const isAdmin = user?.role === "admin";

  const navItems: NavItem[] = [
    { href: "/roadmap", label: "Lộ trình" },
    { href: "/grammar", label: "Ngữ pháp" },
    { href: "/pronunciation", label: "IPA" },
    { href: "/dictionary", label: "Từ điển" },
    { href: "/review", label: "Ôn tập", badge: dueCount > 0 ? dueCount : undefined },
    { href: "/battle", label: "Đấu trí" },
    { href: "/leaderboard", label: "Xếp hạng" },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        {/* Logo */}
        <Link href="/" className="group flex shrink-0 items-center gap-1.5 font-display text-lg font-bold text-ink sm:gap-2 sm:text-xl">
          <MascotSvg className="mascot-wiggle h-8 w-8 sm:h-9 sm:w-9" />
          <span className="transition-colors group-hover:text-brand">{SITE_NAME}</span>
          <span className="hidden rounded-md border-2 border-ink bg-accent px-1.5 py-0.5 text-[11px] font-bold text-zinc-950 transition-transform duration-200 group-hover:-rotate-3 sm:inline">
            A1→B2
          </span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-xl border-2 px-3 py-1.5 text-sm font-semibold transition-all duration-200 active:translate-y-[1px]",
                isActive(item.href)
                  ? "border-ink bg-accent text-zinc-950 shadow-neo-sm"
                  : "border-transparent text-ink hover:-translate-y-[1px] hover:border-ink hover:bg-paper hover:shadow-neo-sm",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="motion-badge-pulse ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-ink bg-brand px-1 text-[11px] font-bold text-white">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </Link>
          ))}
          {isAdmin ? (
            <Link
              href="/admin"
              className={cn(
                "rounded-xl border-2 px-3 py-1.5 text-sm font-bold transition-all duration-200 hover:-translate-y-[1px] hover:shadow-neo-sm active:translate-y-[1px]",
                isActive("/admin")
                  ? "border-ink bg-brand text-white shadow-neo-sm"
                  : "border-ink bg-rose-100 text-zinc-950 hover:bg-rose-200",
              )}
            >
              Admin
            </Link>
          ) : null}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/progress"
            title="Xem tiến độ học"
            className={cn(
              "hidden min-h-[40px] items-center gap-2 rounded-xl border-2 border-ink bg-paper px-2.5 py-1 text-xs font-bold transition-all duration-200 hover:-translate-y-[1px] hover:bg-accent/25 hover:shadow-neo-sm sm:inline-flex",
              xpBump && "motion-xp-bump bg-accent/55",
            )}
          >
            <span title="Chuỗi ngày học" className="inline-flex items-center gap-1">
              <FlameIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              {streak}
            </span>
            <span className="text-muted">·</span>
            <span title="Tổng XP" className="inline-flex items-center gap-1">
              <ZapIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              {formatNumber(progress.xp)}
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
            aria-label="Đổi giao diện sáng tối"
            className="neo-btn h-10 w-10 bg-card p-0 text-ink"
          >
            <span key={theme} className="motion-spin-pop inline-flex">
              {theme === "dark" ? <SunIcon className="h-5 w-5 text-amber-400" /> : <MoonIcon className="h-5 w-5 text-indigo-600" />}
            </span>
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/settings"
                className="neo-surface inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-ink bg-card px-2.5 py-1 text-sm font-semibold shadow-neo-sm hover:-translate-y-[1px] hover:bg-paper hover:shadow-neo"
              >
                <UserAvatar name={user.name} image={user.image} size="xs" className="border" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: "/" })}
                className="neo-btn min-h-[40px] bg-paper px-2.5 py-1.5 text-xs"
              >
                Thoát
              </button>
            </div>
          ) : (
            <Link href="/login" className="neo-btn min-h-[40px] shrink-0 whitespace-nowrap bg-ink px-3 py-1.5 text-xs text-card sm:px-3.5 sm:text-sm">
              Đăng nhập
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={menuOpen}
            className="neo-btn h-10 w-10 bg-card p-0 text-ink lg:hidden"
          >
            <span key={menuOpen ? "open" : "closed"} className="motion-spin-pop inline-flex">
              {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile drawer (trượt mở/đóng mượt 2 chiều) */}
      <div
        data-open={menuOpen ? "true" : "false"}
        aria-hidden={!menuOpen}
        className={cn("mobile-drawer bg-card lg:hidden", menuOpen && "border-t-2 border-ink")}
      >
        <div>
          <div className="px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "neo-surface flex items-center justify-between rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold active:scale-[0.98]",
                    isActive(item.href) ? "bg-accent text-zinc-950 shadow-neo-sm" : "bg-paper hover:bg-accent/20",
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="rounded-full bg-brand px-1.5 text-xs font-bold text-white">{item.badge}</span>
                  ) : null}
                </Link>
              ))}
              <Link
                href="/progress"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
                className="neo-surface rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold hover:bg-accent/20 active:scale-[0.98]"
              >
                Tiến độ (🔥{streak})
              </Link>
              {user ? (
                <Link
                  href="/settings"
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => setMenuOpen(false)}
                  className="neo-surface rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold hover:bg-accent/20 active:scale-[0.98]"
                >
                  Cài đặt
                </Link>
              ) : null}
              {isAdmin ? (
                <Link
                  href="/admin"
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={() => setMenuOpen(false)}
                  className="neo-surface col-span-2 rounded-xl border-2 border-ink bg-brand px-3 py-2 text-center text-sm font-bold text-white active:scale-[0.98]"
                >
                  Trang quản trị Admin
                </Link>
              ) : null}
            </div>
            {user ? (
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => {
                  setMenuOpen(false);
                  void signOut({ callbackUrl: "/" });
                }}
                className="neo-btn mt-3 w-full bg-paper py-2 text-sm"
              >
                Đăng xuất ({user.email})
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
