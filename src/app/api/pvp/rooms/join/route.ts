import { NextResponse, type NextRequest } from "next/server";
import { authenticateApi } from "@/server/auth/session";
import { parseHeroId, publicView, pvpService, toParticipant } from "@/server/pvp/service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: { code?: unknown; heroId?: unknown };
  try {
    body = (await request.json()) as { code?: unknown; heroId?: unknown };
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ." }, { status: 400 });
  }

  if (typeof body.code !== "string" || body.code.trim().length < 4) {
    return NextResponse.json({ error: "Vui lòng nhập mã phòng 6 ký tự." }, { status: 400 });
  }

  const guest = await toParticipant(auth.user, parseHeroId(body.heroId));
  const res = await pvpService.joinRoom(body.code, guest);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });

  return NextResponse.json({
    matchId: res.match.id,
    match: publicView(res.match, auth.user.id),
  });
}
