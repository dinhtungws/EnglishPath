import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/server/storage/supabase";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    ok: true,
    storage: isSupabaseConfigured() ? "supabase" : "local-json",
    timestamp: new Date().toISOString(),
  });
}
