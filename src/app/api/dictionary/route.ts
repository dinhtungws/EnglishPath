import { NextResponse, type NextRequest } from "next/server";
import { listPartsOfSpeech, searchDictionary } from "@/data/dictionary-search";
import { LEVEL_IDS } from "@/lib/constants";
import { getOverrides } from "@/server/repos/overrides";
import type { CefrLevel } from "@/types/content";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q") ?? "";
  const rawLevel = (searchParams.get("level") ?? "").toUpperCase();
  const level = LEVEL_IDS.includes(rawLevel as CefrLevel) ? (rawLevel as CefrLevel) : "";
  const pos = searchParams.get("pos") ?? "";
  const limit = Number(searchParams.get("limit") ?? "30");
  const offset = Number(searchParams.get("offset") ?? "0");

  const overrides = await getOverrides().catch((err) => {
    console.error("[api/dictionary] getOverrides failed:", err);
    return {} as Record<string, string>;
  });
  const page = searchDictionary({
    q,
    level,
    pos,
    limit: Number.isFinite(limit) ? limit : 30,
    offset: Number.isFinite(offset) ? offset : 0,
    overrides,
  });

  return NextResponse.json({
    ...page,
    partsOfSpeech: listPartsOfSpeech(),
  });
}
