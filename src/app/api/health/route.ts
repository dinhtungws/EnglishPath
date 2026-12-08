import { NextResponse } from "next/server";
import { getSupabase, isSupabaseConfigured } from "@/server/storage/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  let dbStatus: "local" | "ok" | "missing_tables" | "auth_error" | "unreachable" = configured ? "ok" : "local";

  if (configured) {
    try {
      const sb = getSupabase();
      if (sb) {
        const { error } = await sb.from("users").select("id", { head: true, count: "exact" });
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes("does not exist") || msg.includes("could not find the table") || msg.includes("schema cache")) {
            dbStatus = "missing_tables";
          } else if (msg.includes("jwt") || msg.includes("api key") || msg.includes("invalid") || msg.includes("unauthorized")) {
            dbStatus = "auth_error";
          } else {
            dbStatus = "unreachable";
          }
        }
      }
    } catch {
      dbStatus = "unreachable";
    }
  }

  return NextResponse.json({
    ok: true,
    storage: configured ? "supabase" : "local-json",
    db: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
