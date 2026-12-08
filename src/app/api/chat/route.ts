import { NextResponse } from "next/server";
import { generateAssistantReply } from "@/server/assistant/engine";
import type { ChatTurn, ChatUserContext } from "@/server/assistant/types";
import { getOverrides } from "@/server/repos/overrides";

export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const stamps = (rateBuckets.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (stamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(key, stamps);
    return true;
  }
  stamps.push(now);
  rateBuckets.set(key, stamps);
  // Dọn bucket quá cũ định kỳ để không phình RAM
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets) {
      if (v.length === 0 || now - v[v.length - 1] > RATE_WINDOW_MS) {
        rateBuckets.delete(k);
      }
    }
  }
  return false;
}

function sanitizeHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatTurn[] = [];
  for (const item of raw.slice(-6)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if ((rec.role === "user" || rec.role === "assistant") && typeof rec.content === "string") {
      const text = rec.content.trim().slice(0, 600);
      if (text) out.push({ role: rec.role, content: text });
    }
  }
  return out;
}

function sanitizeContext(raw: unknown): ChatUserContext {
  if (!raw || typeof raw !== "object") return {};
  const rec = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);
  return {
    pathname: typeof rec.pathname === "string" ? rec.pathname.slice(0, 120) : undefined,
    xp: num(rec.xp),
    streak: num(rec.streak),
    dueCount: num(rec.dueCount),
    masteredCount: num(rec.masteredCount),
    completedLessons: num(rec.completedLessons),
  };
}

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientKey = forwarded || request.headers.get("cf-connecting-ip") || "local";

  if (isRateLimited(clientKey)) {
    return NextResponse.json(
      { error: "Bạn đang hỏi hơi nhanh, vui lòng đợi vài giây rồi thử lại nhé!" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Thiếu nội dung câu hỏi." }, { status: 400 });
  }

  const rec = body as Record<string, unknown>;
  const message = typeof rec.message === "string" ? rec.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Vui lòng nhập câu hỏi của bạn." }, { status: 400 });
  }
  if (message.length > 600) {
    return NextResponse.json({ error: "Câu hỏi quá dài (tối đa 600 ký tự)." }, { status: 400 });
  }

  const history = sanitizeHistory(rec.history);
  const context = sanitizeContext(rec.context);

  let overrides: Record<string, string> = {};
  try {
    overrides = await getOverrides();
  } catch {
    overrides = {};
  }

  const result = await generateAssistantReply(message, history, context, overrides);
  return NextResponse.json(result);
}
