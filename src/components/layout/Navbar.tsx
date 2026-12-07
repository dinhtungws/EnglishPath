"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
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
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
          <MascotSvg className="h-9 w-9" />
          <span>{SITE_NAME}</span>
          <span className="hidden rounded-md border-2 border-ink bg-accent px-1.5 py-0.5 text-[11px] font-bold text-zinc-950 sm:inline">
            A1→6.5
          </span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-xl border-2 px-3 py-1.5 text-sm font-semibold transition",
                isActive(item.href)
                  ? "border-ink bg-accent text-zinc-950 shadow-neo-sm"
                  : "border-transparent text-ink hover:border-ink hover:bg-paper",
              )}
            >
              {item.label}
              {item.badge ? (
                <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-ink bg-brand px-1 text-[11px] font-bold text-white">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </Link>
          ))}
          {isAdmin ? (
            <Link
              href="/admin"
              className={cn(
                "rounded-xl border-2 px-3 py-1.5 text-sm font-bold transition",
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
        <div className="flex items-center gap-2">
          <Link
            href="/progress"
            title="Xem tiến độ học"
            className="hidden items-center gap-2 rounded-xl border-2 border-ink bg-paper px-2.5 py-1 text-xs font-bold sm:inline-flex"
          >
            <span title="Chuỗi ngày học">🔥 {streak}</span>
            <span className="text-muted">·</span>
            <span title="Tổng XP">⚡ {formatNumber(progress.xp)}</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
            aria-label="Đổi giao diện sáng tối"
            className="neo-btn bg-card px-2.5 py-1.5 text-sm"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/settings"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-2.5 py-1 text-sm font-semibold shadow-neo-sm hover:bg-paper"
              >
                <UserAvatar name={user.name} image={user.image} size="xs" className="border" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: "/" })}
                className="neo-btn bg-paper px-2.5 py-1.5 text-xs"
              >
                Thoát
              </button>
            </div>
          ) : (
            <Link href="/login" className="neo-btn bg-ink px-3.5 py-1.5 text-sm text-card">
              Đăng nhập
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Mở menu"
            aria-expanded={menuOpen}
            className="neo-btn bg-card px-2.5 py-1.5 text-sm lg:hidden"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen ? (
        <div className="border-t-2 border-ink bg-card px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold",
                  isActive(item.href) ? "bg-accent text-zinc-950" : "bg-paper",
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
              onClick={() => setMenuOpen(false)}
              className="rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold"
            >
              Tiến độ (🔥{streak})
            </Link>
            {user ? (
              <Link
                href="/settings"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold"
              >
                Cài đặt
              </Link>
            ) : null}
            {isAdmin ? (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="col-span-2 rounded-xl border-2 border-ink bg-brand px-3 py-2 text-center text-sm font-bold text-white"
              >
                Trang quản trị Admin
              </Link>
            ) : null}
          </div>
          {user ? (
            <button
              type="button"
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
      ) : null}
    </header>
  );
}
