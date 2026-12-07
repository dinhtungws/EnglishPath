import { NextResponse, type NextRequest } from "next/server";
import { authenticateApi } from "@/server/auth/session";
import { publicView, pvpService } from "@/server/pvp/service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: { id: string } }) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: { round?: unknown; optionIndex?: unknown };
  try {
    body = (await request.json()) as { round?: unknown; optionIndex?: unknown };
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ." }, { status: 400 });
  }

  if (typeof body.round !== "number" || typeof body.optionIndex !== "number") {
    return NextResponse.json({ error: "Thiếu round hoặc optionIndex." }, { status: 400 });
  }

  const res = await pvpService.submitAnswer(context.params.id, auth.user.id, body.round, body.optionIndex);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });

  return NextResponse.json({ match: publicView(res.match, auth.user.id) });
}
