import { NextResponse, type NextRequest } from "next/server";
import { mergeProgress } from "@/lib/progress-merge";
import { sanitizeProgress } from "@/lib/progress-validate";
import { authenticateApi } from "@/server/auth/session";
import { getProgress, saveProgress } from "@/server/repos/progress";
import { createEmptyProgress } from "@/types/progress";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  const progress = (await getProgress(auth.user.id)) ?? createEmptyProgress();
  return NextResponse.json({ progress });
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const raw = typeof body === "object" && body !== null && "progress" in body
    ? (body as { progress: unknown; merge?: boolean }).progress
    : body;
  const shouldMerge = typeof body === "object" && body !== null && (body as { merge?: boolean }).merge === true;

  const clean = sanitizeProgress(raw);
  if (!clean) {
    return NextResponse.json({ error: "Cấu trúc tiến độ không hợp lệ" }, { status: 400 });
  }

  const current = await getProgress(auth.user.id);
  const next = shouldMerge && current ? mergeProgress(current, clean) : clean;
  const saved = await saveProgress(auth.user.id, next);
  return NextResponse.json({ progress: saved });
}
