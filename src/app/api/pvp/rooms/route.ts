import { NextResponse, type NextRequest } from "next/server";
import { authenticateApi } from "@/server/auth/session";
import { parseHeroId, parseLevel, publicView, pvpService, toParticipant } from "@/server/pvp/service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: { level?: unknown; heroId?: unknown } = {};
  try {
    body = (await request.json()) as { level?: unknown; heroId?: unknown };
  } catch {
    // Dùng giá trị mặc định
  }

  const level = parseLevel(body.level);
  const host = await toParticipant(auth.user, parseHeroId(body.heroId));
  const match = await pvpService.createRoom(host, level);

  return NextResponse.json({
    matchId: match.id,
    roomCode: match.roomCode,
    match: publicView(match, auth.user.id),
  });
}
