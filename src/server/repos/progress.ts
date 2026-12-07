import path from "node:path";
import { createEmptyProgress, type Progress } from "@/types/progress";
import { JsonFile, STORAGE_DIR, listFiles } from "../storage/json-file";
import { getSupabase, throwIfDbError } from "../storage/supabase";

const PROGRESS_DIR = path.join(STORAGE_DIR, "progress");
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Giới hạn XP tăng tối đa mỗi lần lưu để chặn gian lận đơn giản từ client. */
const MAX_XP_JUMP = 2000;

function fileFor(userId: string): JsonFile<Progress | null> {
  if (!SAFE_ID.test(userId)) throw new Error("userId không hợp lệ");
  return new JsonFile<Progress | null>(path.join(PROGRESS_DIR, `${userId}.json`), () => null);
}

export async function getProgress(userId: string): Promise<Progress | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("user_progress")
      .select("data")
      .eq("user_id", userId)
      .maybeSingle();
    throwIfDbError(error, "progress.get");
    return data ? ({ ...createEmptyProgress(), ...(data.data as Progress) }) : null;
  }
  return fileFor(userId).read();
}

export async function saveProgress(userId: string, incoming: Progress): Promise<Progress> {
  const sb = getSupabase();
  if (sb) {
    const current = await getProgress(userId);
    const baseXp = current?.xp ?? 0;
    const safe: Progress = { ...incoming, xp: Math.min(incoming.xp, baseXp + MAX_XP_JUMP) };
    const { error } = await sb.from("user_progress").upsert({
      user_id: userId,
      data: safe,
      updated_at: new Date().toISOString(),
    });
    throwIfDbError(error, "progress.save");
    return safe;
  }

  const target = fileFor(userId);
  const current = await target.read();
  const baseXp = current?.xp ?? 0;
  const safe: Progress = { ...incoming, xp: Math.min(incoming.xp, baseXp + MAX_XP_JUMP) };
  await target.update(() => safe);
  return safe;
}

export async function deleteProgress(userId: string): Promise<void> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from("user_progress").delete().eq("user_id", userId);
    throwIfDbError(error, "progress.delete");
    return;
  }
  await fileFor(userId).update(() => null);
}

export interface ProgressEntry {
  userId: string;
  progress: Progress;
}

/** Toàn bộ tiến độ (dùng cho bảng xếp hạng và thống kê admin). */
export async function listAllProgress(): Promise<ProgressEntry[]> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("user_progress").select("user_id, data");
    throwIfDbError(error, "progress.listAll");
    return ((data ?? []) as Array<{ user_id: string; data: Progress }>).map((row) => ({
      userId: row.user_id,
      progress: { ...createEmptyProgress(), ...row.data },
    }));
  }

  const names = await listFiles(PROGRESS_DIR);
  const entries: ProgressEntry[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const userId = name.slice(0, -".json".length);
    if (!SAFE_ID.test(userId)) continue;
    const progress = await fileFor(userId).read();
    if (progress) entries.push({ userId, progress: { ...createEmptyProgress(), ...progress } });
  }
  return entries;
}
