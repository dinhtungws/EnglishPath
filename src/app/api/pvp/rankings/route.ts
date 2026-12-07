import { NextResponse } from "next/server";
import { getPublicPvpRankings } from "@/server/repos/rankings-view";

export const dynamic = "force-dynamic";

export async function GET() {
  const rankings = await getPublicPvpRankings(30);
  return NextResponse.json({ rankings });
}
