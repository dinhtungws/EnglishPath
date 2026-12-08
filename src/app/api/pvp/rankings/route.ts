import { NextResponse } from "next/server";
import { getPublicPvpRankings } from "@/server/repos/rankings-view";

export const dynamic = "force-dynamic";

export async function GET() {
  const rankings = await getPublicPvpRankings(30).catch((err) => {
    console.error("[api/pvp/rankings] failed:", err);
    return [];
  });
  return NextResponse.json({ rankings });
}
