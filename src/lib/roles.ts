/** Quy tắc vai trò (thuần, không phụ thuộc server) - dễ kiểm thử. */

import type { Role } from "../types/user";

/** Tách chuỗi "a@x.com, B@y.com" thành mảng email viết thường, bỏ trùng và rỗng. */
export function parseEmailList(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const emails = raw
    .split(/[,;\s]+/)
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"));
  return [...new Set(emails)];
}

export function isEnvAdmin(email: string, adminEmails: readonly string[]): boolean {
  return adminEmails.includes(email.trim().toLowerCase());
}

/**
 * Vai trò cuối cùng của một người dùng:
 * - Email nằm trong ADMIN_EMAILS luôn là admin (không thể bị hạ quyền qua giao diện).
 * - Ngược lại dùng vai trò đã lưu.
 */
export function resolveRole(email: string, storedRole: Role | undefined, adminEmails: readonly string[]): Role {
  if (isEnvAdmin(email, adminEmails)) return "admin";
  return storedRole === "admin" ? "admin" : "user";
}
