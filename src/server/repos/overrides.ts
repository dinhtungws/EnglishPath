import path from "node:path";
import { JsonFile, STORAGE_DIR } from "../storage/json-file";
import { getSupabase, throwIfDbError } from "../storage/supabase";

/** Nghĩa tiếng Việt do admin bổ sung / chỉnh sửa, khoá "từ|loại từ". */
interface OverridesDb {
  vi: Record<string, string>;
  updatedAt: string;
}

const file = new JsonFile<OverridesDb>(path.join(STORAGE_DIR, "overrides.json"), () => ({
  vi: {},
  updatedAt: "1970-01-01T00:00:00.000Z",
}));

export async function getOverrides(): Promise<Record<string, string>> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("dictionary_overrides").select("key, vi");
    throwIfDbError(error, "overrides.get");
    const map: Record<string, string> = {};
    for (const row of (data ?? []) as Array<{ key: string; vi: string }>) {
      map[row.key] = row.vi;
    }
    return map;
  }
  const db = await file.read();
  return db.vi;
}

export async function setOverride(key: string, vi: string): Promise<void> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from("dictionary_overrides").upsert({
      key,
      vi,
      updated_at: new Date().toISOString(),
    });
    throwIfDbError(error, "overrides.set");
    return;
  }
  await file.update((db) => {
    db.vi[key] = vi;
    db.updatedAt = new Date().toISOString();
  });
}

export async function removeOverride(key: string): Promise<void> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from("dictionary_overrides").delete().eq("key", key);
    throwIfDbError(error, "overrides.remove");
    return;
  }
  await file.update((db) => {
    delete db.vi[key];
    db.updatedAt = new Date().toISOString();
  });
}
