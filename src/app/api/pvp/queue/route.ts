import { NextResponse, type NextRequest } from "next/server";
import { authenticateApi } from "@/server/auth/session";
import { parseHeroId, parseLevel, publicView, pvpService, toParticipant } from "@/server/pvp/service";
import { getPlayerPvpStats } from "@/server/repos/pvp";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  const [status, stats] = await Promise.all([
    pvpService.getQueueStatus(auth.user.id),
    getPlayerPvpStats(auth.user.id),
  ]);
  return NextResponse.json({ ...status, stats });
}

export async function POST(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: { level?: unknown; heroId?: unknown } = {};
  try {
    body = (await request.json()) as { level?: unknown; heroId?: unknown };
  } catch {
    // Dùng giá trị mặc định nếu body trống
  }

  const level = parseLevel(body.level);
  const participant = await toParticipant(auth.user, parseHeroId(body.heroId));
  const result = await pvpService.joinQueue(participant, level);

  if (result.status === "matched") {
    return NextResponse.json({
      status: "matched",
      matchId: result.match.id,
      match: publicView(result.match, auth.user.id),
    });
  }

  return NextResponse.json({ status: "queued", position: result.position, level });
}

export async function DELETE() {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  await pvpService.leaveQueue(auth.user.id);
  return NextResponse.json({ ok: true });
}
