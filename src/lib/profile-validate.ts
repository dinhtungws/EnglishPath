/** Kiểm tra & chuẩn hoá tên hiển thị và ảnh đại diện (avatar). */

export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 40;
export const MAX_AVATAR_BYTES = 1_500_000; // 1.5 MB

export interface AvatarPreset {
  id: string;
  label: string;
  /** Giá trị lưu trong `user.image`: dạng "preset:<id>" */
  value: string;
  bgClass: string;
  emoji?: string;
  heroId?: "knight" | "axe" | "assassin" | "mage";
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "knight", label: "Kỵ sĩ", value: "preset:knight", bgClass: "bg-rose-100", heroId: "knight" },
  { id: "axe", label: "Chiến binh rìu", value: "preset:axe", bgClass: "bg-amber-100", heroId: "axe" },
  { id: "assassin", label: "Sát thủ", value: "preset:assassin", bgClass: "bg-emerald-100", heroId: "assassin" },
  { id: "mage", label: "Pháp sư", value: "preset:mage", bgClass: "bg-violet-100", heroId: "mage" },
  { id: "owl", label: "Cú học giả", value: "preset:owl", bgClass: "bg-amber-200", emoji: "🦉" },
  { id: "fox", label: "Cáo thông minh", value: "preset:fox", bgClass: "bg-orange-200", emoji: "🦊" },
  { id: "cat", label: "Mèo chăm chỉ", value: "preset:cat", bgClass: "bg-sky-200", emoji: "🐱" },
  { id: "dragon", label: "Rồng IELTS", value: "preset:dragon", bgClass: "bg-teal-200", emoji: "🐉" },
];

export function isValidAvatarPreset(value: string): boolean {
  return AVATAR_PRESETS.some((preset) => preset.value === value);
}

export function findAvatarPreset(value: string | null | undefined): AvatarPreset | undefined {
  if (!value) return undefined;
  return AVATAR_PRESETS.find((preset) => preset.value === value);
}

/** Làm sạch và kiểm tra tên người dùng. Trả về null nếu không hợp lệ. */
export function sanitizeDisplayName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Tên phải là chuỗi ký tự." };
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < MIN_NAME_LENGTH) {
    return { ok: false, error: `Tên hiển thị cần ít nhất ${MIN_NAME_LENGTH} ký tự.` };
  }
  if (cleaned.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Tên hiển thị tối đa ${MAX_NAME_LENGTH} ký tự.` };
  }
  return { ok: true, value: cleaned };
}

export type AllowedImageExt = "png" | "jpg" | "webp";

/** Kiểm tra định dạng ảnh thực sự bằng magic bytes (không tin đuôi file/MIME từ client). */
export function detectImageExtension(bytes: Uint8Array): AllowedImageExt | null {
  if (bytes.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function mimeForExtension(ext: AllowedImageExt): string {
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
  }
}
