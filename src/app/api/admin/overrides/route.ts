import { NextResponse, type NextRequest } from "next/server";
import { overrideKey } from "@/data/dictionary-search";
import { authenticateAdminApi } from "@/server/auth/session";
import { getOverrides, removeOverride, setOverride } from "@/server/repos/overrides";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  const overrides = await getOverrides();
  return NextResponse.json({ overrides });
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  let body: { word?: unknown; pos?: unknown; vi?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  if (typeof body.word !== "string" || typeof body.pos !== "string" || typeof body.vi !== "string") {
    return NextResponse.json({ error: "Thiếu word, pos hoặc vi" }, { status: 400 });
  }
  const word = body.word.trim().toLowerCase();
  const pos = body.pos.trim();
  const vi = body.vi.trim();
  if (!word || !pos || !vi || vi.length > 200) {
    return NextResponse.json({ error: "Giá trị không hợp lệ" }, { status: 400 });
  }

  const key = overrideKey(word, pos);
  await setOverride(key, vi);
  return NextResponse.json({ ok: true, key, vi });
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateAdminApi();
  if (auth.error) return auth.error;

  const key = request.nextUrl.searchParams.get("key")?.trim();
  if (!key) {
    return NextResponse.json({ error: "Thiếu key" }, { status: 400 });
  }

  await removeOverride(key);
  return NextResponse.json({ ok: true, key });
}
