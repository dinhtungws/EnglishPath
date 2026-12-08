import { NextResponse } from "next/server";
import { getSupabase, isSupabaseConfigured } from "@/server/storage/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  let dbStatus: "local" | "ok" | "missing_tables" | "auth_error" | "unreachable" = configured ? "ok" : "local";
  let dbHint: string | undefined;

  if (configured) {
    try {
      const sb = getSupabase();
      if (sb) {
        const { error, status } = await sb.from("users").select("id").limit(1);
        if (error) {
          const rawMsg = (error.message || "").slice(0, 120);
          const msg = rawMsg.toLowerCase();
          dbHint = `${status ?? "err"}:${error.code ?? "none"}:${rawMsg}`;
          if (msg.includes("does not exist") || msg.includes("could not find the table") || msg.includes("schema cache") || error.code === "42P01" || error.code === "PGRST205") {
            dbStatus = "missing_tables";
          } else if (status === 401 || status === 403 || msg.includes("jwt") || msg.includes("api key") || msg.includes("invalid") || msg.includes("unauthorized")) {
            dbStatus = "auth_error";
          } else {
            dbStatus = "unreachable";
          }
        }
      }
    } catch (e) {
      dbStatus = "unreachable";
      dbHint = e instanceof Error ? e.message.slice(0, 120) : "network_error";
    }
  }

  return NextResponse.json({
    ok: true,
    storage: configured ? "supabase" : "local-json",
    db: dbStatus,
    ...(dbHint ? { dbHint } : {}),
    timestamp: new Date().toISOString(),
  });
}
