import path from "node:path";
import { resolveRole } from "@/lib/roles";
import type { Role, StoredUser } from "@/types/user";
import { getAdminEmails } from "../config";
import { JsonFile, STORAGE_DIR } from "../storage/json-file";
import { getSupabase, throwIfDbError } from "../storage/supabase";

interface UsersDb {
  users: Record<string, StoredUser>;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  image: string | null;
  google_image: string | null;
  custom_name: boolean;
  custom_image: boolean;
  role: Role;
  disabled: boolean;
  public_profile: boolean;
  created_at: string;
  last_login_at: string;
}

const file = new JsonFile<UsersDb>(path.join(STORAGE_DIR, "users.json"), () => ({ users: {} }));

function fromRow(row: UserRow): StoredUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image,
    googleImage: row.google_image,
    customName: row.custom_name,
    customImage: row.custom_image,
    role: row.role === "admin" ? "admin" : "user",
    disabled: row.disabled,
    publicProfile: row.public_profile !== false,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export interface LoginProfile {
  id: string;
  email: string;
  name: string;
  image: string | null;
}

/** Tạo mới hoặc cập nhật người dùng khi đăng nhập Google (giữ nguyên tên/avatar do người dùng tự đặt). */
export async function upsertOnLogin(profile: LoginProfile): Promise<StoredUser> {
  const now = new Date().toISOString();
  const email = profile.email.toLowerCase();
  const envAdmin = resolveRole(email, undefined, getAdminEmails());

  const sb = getSupabase();
  if (sb) {
    const existing = await getUserById(profile.id);
    if (existing) {
      const { data, error } = await sb
        .from("users")
        .update({
          email,
          google_image: profile.image,
          name: existing.customName ? existing.name : profile.name,
          image: existing.customImage ? existing.image : profile.image,
          last_login_at: now,
        })
        .eq("id", profile.id)
        .select("*")
        .single();
      throwIfDbError(error, "users.updateOnLogin");
      return fromRow(data as UserRow);
    }

    const { data, error } = await sb
      .from("users")
      .insert({
        id: profile.id,
        email,
        name: profile.name,
        image: profile.image,
        google_image: profile.image,
        custom_name: false,
        custom_image: false,
        role: envAdmin,
        disabled: false,
        public_profile: true,
        created_at: now,
        last_login_at: now,
      })
      .select("*")
      .single();
    throwIfDbError(error, "users.insertOnLogin");
    return fromRow(data as UserRow);
  }

  let result!: StoredUser;
  await file.update((db) => {
    const existing = db.users[profile.id];
    result = existing
      ? {
          ...existing,
          email,
          googleImage: profile.image,
          name: existing.customName ? existing.name : profile.name,
          image: existing.customImage ? existing.image : profile.image,
          lastLoginAt: now,
        }
      : {
          id: profile.id,
          email,
          name: profile.name,
          image: profile.image,
          googleImage: profile.image,
          customName: false,
          customImage: false,
          role: envAdmin,
          disabled: false,
          publicProfile: true,
          createdAt: now,
          lastLoginAt: now,
        };
    db.users[profile.id] = result;
  });
  return result;
}

export async function getUserById(id: string): Promise<StoredUser | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("users").select("*").eq("id", id).maybeSingle();
    throwIfDbError(error, "users.getById");
    return data ? fromRow(data as UserRow) : null;
  }
  const db = await file.read();
  return db.users[id] ?? null;
}

export async function listUsers(): Promise<StoredUser[]> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("users")
      .select("*")
      .order("last_login_at", { ascending: false });
    throwIfDbError(error, "users.list");
    return ((data ?? []) as UserRow[]).map(fromRow);
  }
  const db = await file.read();
  return Object.values(db.users).sort((a, b) => b.lastLoginAt.localeCompare(a.lastLoginAt));
}

export async function setRole(id: string, role: Role): Promise<StoredUser | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("users")
      .update({ role })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    throwIfDbError(error, "users.setRole");
    return data ? fromRow(data as UserRow) : null;
  }
  let result: StoredUser | null = null;
  await file.update((db) => {
    const user = db.users[id];
    if (!user) return;
    user.role = role;
    result = user;
  });
  return result;
}

export async function setDisabled(id: string, disabled: boolean): Promise<StoredUser | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("users")
      .update({ disabled })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    throwIfDbError(error, "users.setDisabled");
    return data ? fromRow(data as UserRow) : null;
  }
  let result: StoredUser | null = null;
  await file.update((db) => {
    const user = db.users[id];
    if (!user) return;
    user.disabled = disabled;
    result = user;
  });
  return result;
}

export interface ProfilePatch {
  name?: string;
  image?: string | null;
  customImage?: boolean;
  publicProfile?: boolean;
}

export async function updateUserProfile(id: string, patch: ProfilePatch): Promise<StoredUser | null> {
  const sb = getSupabase();
  if (sb) {
    const update: Record<string, unknown> = {};
    if (patch.name !== undefined) {
      update.name = patch.name;
      update.custom_name = true;
    }
    if (patch.image !== undefined) {
      update.image = patch.image;
      update.custom_image = patch.customImage ?? true;
    }
    if (patch.publicProfile !== undefined) {
      update.public_profile = patch.publicProfile;
    }
    const { data, error } = await sb
      .from("users")
      .update(update)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    throwIfDbError(error, "users.updateProfile");
    return data ? fromRow(data as UserRow) : null;
  }

  let result: StoredUser | null = null;
  await file.update((db) => {
    const user = db.users[id];
    if (!user) return;
    if (patch.name !== undefined) {
      user.name = patch.name;
      user.customName = true;
    }
    if (patch.image !== undefined) {
      user.image = patch.image;
      user.customImage = patch.customImage ?? true;
    }
    if (patch.publicProfile !== undefined) {
      user.publicProfile = patch.publicProfile;
    }
    result = { ...user };
  });
  return result;
}

export async function setPublicProfile(id: string, publicProfile: boolean): Promise<void> {
  await updateUserProfile(id, { publicProfile });
}

/** Vai trò thực tế (đã tính cả ADMIN_EMAILS). */
export function effectiveRole(user: Pick<StoredUser, "email" | "role">): Role {
  return resolveRole(user.email, user.role, getAdminEmails());
}
