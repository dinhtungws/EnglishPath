import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Kết nối Supabase phía SERVER bằng service_role key (bỏ qua RLS sau khi NextAuth đã xác thực).
 * KHÔNG BAO GIỜ import file này vào component client.
 *
 * Khi chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (chạy offline trên máy),
 * getSupabase() trả về null và các repository tự động dùng lưu trữ JSON cục bộ trong storage/.
 */

const globalClient = globalThis as unknown as { __supabaseAdmin?: SupabaseClient };

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  if (!globalClient.__supabaseAdmin) {
    globalClient.__supabaseAdmin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return globalClient.__supabaseAdmin;
}

export function throwIfDbError(error: { message: string } | null, context: string): void {
  if (error) {
    throw new Error(`[Supabase:${context}] ${error.message}`);
  }
}
