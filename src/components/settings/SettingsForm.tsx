"use client";

import { signOut, useSession } from "next-auth/react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AVATAR_PRESETS, MAX_AVATAR_BYTES, MAX_NAME_LENGTH, MIN_NAME_LENGTH } from "@/lib/profile-validate";
import { getRankTier } from "@/lib/ranking";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/user";

interface SettingsFormProps {
  user: SessionUser;
  initialPublicProfile: boolean;
  hasGoogleImage: boolean;
  pvpStats: {
    rating: number;
    wins: number;
    losses: number;
    draws: number;
  };
}

export function SettingsForm({
  user,
  initialPublicProfile,
  hasGoogleImage,
  pvpStats,
}: SettingsFormProps) {
  const { update: refreshSession } = useSession();
  const { theme, setTheme, uiStyle, setUiStyle, accent, setAccent } = useThemePrefs();
  const { resetProgress } = useProgress();

  const [displayName, setDisplayName] = useState(user.name);
  const [savedName, setSavedName] = useState(user.name);
  const [avatar, setAvatar] = useState<string | null>(user.image);
  const [publicProfile, setPublicProfile] = useState(initialPublicProfile);

  const [busy, setBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const [profileError, setProfileError] = useState("");
  const [privacyNotice, setPrivacyNotice] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tier = getRankTier(pvpStats.rating);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProfileNotice("");
    setProfileError("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: displayName }),
      });
      const data = (await res.json()) as { error?: string; user?: { name: string } };
      if (!res.ok || !data.user) {
        setProfileError(data.error ?? "Không thể cập nhật tên.");
        return;
      }
      setSavedName(data.user.name);
      setDisplayName(data.user.name);
      await refreshSession();
      setProfileNotice("Đã cập nhật tên hiển thị!");
    } finally {
      setBusy(false);
    }
  }

  async function selectPreset(presetValue: string) {
    setBusy(true);
    setProfileNotice("");
    setProfileError("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarPreset: presetValue }),
      });
      const data = (await res.json()) as { error?: string; user?: { image: string | null } };
      if (!res.ok || !data.user) {
        setProfileError(data.error ?? "Không thể đổi avatar.");
        return;
      }
      setAvatar(data.user.image);
      await refreshSession();
      setProfileNotice("Đã đổi avatar!");
    } finally {
      setBusy(false);
    }
  }

  async function resetGoogleAvatar() {
    setBusy(true);
    setProfileNotice("");
    setProfileError("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetAvatar: true }),
      });
      const data = (await res.json()) as { error?: string; user?: { image: string | null } };
      if (!res.ok || !data.user) {
        setProfileError(data.error ?? "Không thể khôi phục avatar.");
        return;
      }
      setAvatar(data.user.image);
      await refreshSession();
      setProfileNotice("Đã khôi phục avatar mặc định từ Google.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > MAX_AVATAR_BYTES) {
      setProfileError("Ảnh vượt quá 1.5 MB. Vui lòng chọn ảnh nhỏ hơn.");
      return;
    }

    setBusy(true);
    setProfileNotice("");
    setProfileError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/me/avatar", { method: "POST", body: form });
      const data = (await res.json()) as { error?: string; image?: string };
      if (!res.ok || !data.image) {
        setProfileError(data.error ?? "Tải ảnh thất bại.");
        return;
      }
      setAvatar(data.image);
      await refreshSession();
      setProfileNotice("Đã tải lên avatar mới!");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublic(next: boolean) {
    setPublicProfile(next);
    setBusy(true);
    setPrivacyNotice("");
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicProfile: next }),
      });
      if (res.ok) setPrivacyNotice("Đã lưu cài đặt quyền riêng tư.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Thẻ tóm tắt tài khoản & hạng PvP */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div key={avatar ?? "default"} className="motion-pop">
            <UserAvatar name={savedName} image={avatar} size="lg" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{savedName}</h2>
              <Badge className={user.role === "admin" ? "bg-brand text-white" : "bg-paper"}>
                {user.role === "admin" ? "Quản trị viên (Admin)" : "Học viên"}
              </Badge>
              <Badge className={tier.badgeClass}>
                {tier.icon} {tier.name} · {pvpStats.rating} RP
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted">{user.email}</p>
            <p className="mt-0.5 text-xs text-muted">
              Thành tích PvP: {pvpStats.wins} thắng · {pvpStats.losses} thua · {pvpStats.draws} hòa
            </p>
          </div>
        </div>
        <Button onClick={() => void signOut({ callbackUrl: "/" })}>Đăng xuất</Button>
      </Card>

      {/* Hồ sơ: Đổi tên & Avatar */}
      <Card className="space-y-5">
        <div>
          <h2 className="text-xl font-bold">Hồ sơ hiển thị (Tên & Avatar)</h2>
          <p className="text-xs text-muted">
            Tên và ảnh đại diện của bạn sẽ xuất hiện trên thanh menu, Bảng xếp hạng và Đấu trường PvP. Không bị ghi đè
            khi đăng nhập Google lại.
          </p>
        </div>

        {/* Đổi tên */}
        <form onSubmit={saveName} className="space-y-2">
          <label htmlFor="display-name" className="block text-xs font-bold uppercase text-muted">
            Tên hiển thị ({MIN_NAME_LENGTH}–{MAX_NAME_LENGTH} ký tự)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="display-name"
              type="text"
              value={displayName}
              minLength={MIN_NAME_LENGTH}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="neo-input min-w-[220px] flex-1 rounded-xl border-2 border-ink bg-paper px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button type="submit" variant="primary" disabled={busy || displayName.trim() === savedName}>
              Lưu tên mới
            </Button>
          </div>
        </form>

        {/* Chọn Avatar có sẵn */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase text-muted">Chọn avatar nhanh</p>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {AVATAR_PRESETS.map((preset) => {
              const selected = avatar === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void selectPreset(preset.value)}
                  title={preset.label}
                  className={cn(
                    "neo-surface flex flex-col items-center gap-1 rounded-xl border-2 p-1.5 active:scale-95",
                    selected
                      ? "motion-pop -translate-y-0.5 border-ink bg-accent/40 shadow-neo-sm"
                      : "border-transparent bg-paper hover:-translate-y-0.5 hover:border-ink hover:shadow-neo-sm",
                  )}
                >
                  <UserAvatar name={preset.label} image={preset.value} size="md" />
                  <span className="w-full truncate text-center text-[10px] font-semibold">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tải ảnh từ máy */}
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-ink/10 pt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleUploadFile(e)}
            className="hidden"
          />
          <Button size="sm" variant="accent" disabled={busy} onClick={() => fileInputRef.current?.click()}>
            📷 Tải ảnh từ máy (≤ 1.5 MB)
          </Button>
          {hasGoogleImage ? (
            <Button size="sm" disabled={busy} onClick={() => void resetGoogleAvatar()}>
              Dùng lại ảnh Google
            </Button>
          ) : null}
          <span className="text-xs text-muted">Hỗ trợ PNG, JPEG, WebP.</span>
        </div>

        {profileError ? (
          <p className="motion-shake rounded-lg border-2 border-ink bg-rose-100 px-3 py-2 text-xs font-bold text-zinc-950">
            ⚠️ {profileError}
          </p>
        ) : null}
        {profileNotice ? (
          <p className="motion-feedback-bar rounded-lg border-2 border-ink bg-emerald-100 px-3 py-2 text-xs font-bold text-zinc-950">
            ✓ {profileNotice}
          </p>
        ) : null}
      </Card>

      {/* Giao diện & phát âm */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Giao diện & phát âm</h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-muted">Chế độ màu</p>
            <div className="flex gap-2">
              <Button size="sm" variant={theme === "light" ? "primary" : "secondary"} onClick={() => setTheme("light")}>
                ☀️ Sáng
              </Button>
              <Button size="sm" variant={theme === "dark" ? "primary" : "secondary"} onClick={() => setTheme("dark")}>
                🌙 Tối
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-muted">Phong cách khung</p>
            <div className="flex gap-2">
              <Button size="sm" variant={uiStyle === "neo" ? "primary" : "secondary"} onClick={() => setUiStyle("neo")}>
                Neo thẳng
              </Button>
              <Button
                size="sm"
                variant={uiStyle === "sketch" ? "primary" : "secondary"}
                onClick={() => setUiStyle("sketch")}
              >
                Vẽ tay
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-muted">Giọng đọc tiếng Anh</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={accent === "en-US" ? "primary" : "secondary"}
                onClick={() => setAccent("en-US")}
              >
                🇺🇸 Mỹ (US)
              </Button>
              <Button
                size="sm"
                variant={accent === "en-GB" ? "primary" : "secondary"}
                onClick={() => setAccent("en-GB")}
              >
                🇬🇧 Anh (UK)
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Quyền riêng tư & dữ liệu */}
      <Card className="space-y-3">
        <h2 className="text-xl font-bold">Quyền riêng tư & dữ liệu</h2>
        <label className="neo-surface flex cursor-pointer items-center justify-between gap-4 rounded-xl border-2 border-ink/20 bg-paper p-3 hover:border-ink">
          <div>
            <p className="text-sm font-bold">Hiển thị tên trên Bảng xếp hạng</p>
            <p className="text-xs text-muted">Tắt tuỳ chọn này nếu bạn muốn học riêng tư.</p>
          </div>
          <span className="relative inline-flex items-center">
            <input
              type="checkbox"
              checked={publicProfile}
              disabled={busy}
              onChange={(e) => void togglePublic(e.target.checked)}
              className="peer sr-only"
            />
            <span
              data-checked={publicProfile ? "true" : "false"}
              className="neo-switch peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-disabled:opacity-50"
            >
              <span className="neo-switch-thumb" />
            </span>
          </span>
        </label>
        {privacyNotice ? <p className="motion-feedback-bar text-xs font-semibold text-good">{privacyNotice}</p> : null}

        <div className="pt-2">
          <Button
            variant="bad"
            size="sm"
            onClick={() => {
              if (window.confirm("Bạn chắc chắn muốn xoá toàn bộ XP, chuỗi ngày và thẻ SRS?")) {
                resetProgress();
              }
            }}
          >
            Đặt lại tiến độ học về 0
          </Button>
        </div>
      </Card>
    </div>
  );
}
