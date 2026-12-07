import { NextResponse, type NextRequest } from "next/server";
import { authenticateApi } from "@/server/auth/session";
import { publicView, pvpService } from "@/server/pvp/service";

export const dynamic = "force-dynamic";

export async function POST(_request: NextRequest, context: { params: { id: string } }) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  const res = await pvpService.reportTabSwitch(context.params.id, auth.user.id);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });

  return NextResponse.json({ match: publicView(res.match, auth.user.id) });
}
