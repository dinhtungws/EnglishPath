/** Kiểu người dùng & vai trò. */

export type Role = "user" | "admin";

/** Người dùng đang đăng nhập (phía server và client). */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
}

/** Bản ghi người dùng lưu trong storage/users.json. */
export interface StoredUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  /** Ảnh đại diện gốc từ Google (dùng để khôi phục nếu người dùng muốn). */
  googleImage?: string | null;
  /** Đánh dấu người dùng đã tự đổi tên — không ghi đè khi đăng nhập Google lại. */
  customName?: boolean;
  /** Đánh dấu người dùng đã tự đổi avatar — không ghi đè khi đăng nhập Google lại. */
  customImage?: boolean;
  role: Role;
  disabled: boolean;
  /** Cho phép hiển thị tên trên bảng xếp hạng. */
  publicProfile: boolean;
  createdAt: string;
  lastLoginAt: string;
}
