"use client";

import { ChibiFighter } from "@/components/battle/sprites/ChibiFighter";
import { findAvatarPreset } from "@/lib/profile-validate";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  image?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-2xl",
};

/**
 * Hiển thị avatar thống nhất toàn trang:
 * - Avatar mẫu (`preset:knight`, `preset:owl`, ...)
 * - Ảnh tải lên (`/api/avatars/...`) hoặc ảnh Google (`https://...`)
 * - Chữ cái đầu tên người dùng nếu chưa có ảnh
 */
export function UserAvatar({ name, image, size = "sm", className }: UserAvatarProps) {
  const safeName = name?.trim() || "U";
  const preset = findAvatarPreset(image);

  if (preset) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-ink",
          preset.bgClass,
          SIZE_MAP[size],
          className,
        )}
        title={safeName}
      >
        {preset.heroId ? (
          <ChibiFighter heroId={preset.heroId} state="idle" facing="right" className="h-[115%] w-[115%] translate-y-[6%]" />
        ) : (
          <span aria-hidden="true">{preset.emoji}</span>
        )}
      </span>
    );
  }

  if (image && (image.startsWith("/api/avatars/") || image.startsWith("https://"))) {
    return (
      <img
        src={image}
        alt={safeName}
        className={cn("shrink-0 rounded-full border-2 border-ink object-cover", SIZE_MAP[size], className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink bg-accent font-bold text-zinc-950",
        SIZE_MAP[size],
        className,
      )}
      title={safeName}
    >
      {safeName.slice(0, 1).toUpperCase()}
    </span>
  );
}
