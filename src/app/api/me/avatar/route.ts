import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { detectImageExtension, MAX_AVATAR_BYTES, mimeForExtension } from "@/lib/profile-validate";
import { authenticateApi } from "@/server/auth/session";
import { updateUserProfile } from "@/server/repos/users";
import { STORAGE_DIR } from "@/server/storage/json-file";
import { getSupabase } from "@/server/storage/supabase";

export const dynamic = "force-dynamic";

const AVATARS_DIR = path.join(STORAGE_DIR, "avatars");
const SAFE_UID = /^[A-Za-z0-9_-]{1,64}$/;

export async function POST(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  if (!SAFE_UID.test(auth.user.id)) {
    return NextResponse.json({ error: "Mã người dùng không hợp lệ." }, { status: 400 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Thiếu dữ liệu ảnh tải lên." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Vui lòng chọn một file ảnh." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json({ error: "Ảnh tối đa 1.5 MB (PNG, JPEG hoặc WebP)." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExtension(buffer);
  if (!ext) {
    return NextResponse.json(
      { error: "Định dạng ảnh không hợp lệ. Chỉ chấp nhận PNG, JPEG hoặc WebP." },
      { status: 400 },
    );
  }

  const fileName = `${auth.user.id}.${ext}`;
  const sb = getSupabase();

  if (sb) {
    const contentType = mimeForExtension(ext);
    const { error: uploadErr } = await sb.storage
      .from("avatars")
      .upload(fileName, buffer, { contentType, upsert: true });
    if (uploadErr) {
      return NextResponse.json({ error: `Tải ảnh lên Supabase thất bại: ${uploadErr.message}` }, { status: 500 });
    }
    // Xoá ảnh cũ khác đuôi (nếu có)
    const stale = (["png", "jpg", "webp"] as const)
      .filter((old) => old !== ext)
      .map((old) => `${auth.user.id}.${old}`);
    if (stale.length > 0) {
      await sb.storage.from("avatars").remove(stale).catch(() => undefined);
    }

    const { data: pub } = sb.storage.from("avatars").getPublicUrl(fileName);
    const imageUrl = `${pub.publicUrl}?v=${Date.now()}`;
    await updateUserProfile(auth.user.id, { image: imageUrl, customImage: true });
    return NextResponse.json({ ok: true, image: imageUrl });
  }

  // Fallback lưu file cục bộ khi chạy offline chưa bật Supabase
  await fs.mkdir(AVATARS_DIR, { recursive: true });
  for (const oldExt of ["png", "jpg", "webp"] as const) {
    if (oldExt !== ext) {
      await fs.unlink(path.join(AVATARS_DIR, `${auth.user.id}.${oldExt}`)).catch(() => undefined);
    }
  }

  const dest = path.join(AVATARS_DIR, fileName);
  const temp = `${dest}.${process.pid}.tmp`;
  await fs.writeFile(temp, buffer);
  await fs.rename(temp, dest);

  const imageUrl = `/api/avatars/${fileName}?v=${Date.now()}`;
  await updateUserProfile(auth.user.id, { image: imageUrl, customImage: true });

  return NextResponse.json({ ok: true, image: imageUrl });
}
