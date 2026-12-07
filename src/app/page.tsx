import Link from "next/link";
import { BATTLE_HEROES } from "@/components/battle/battle-data";
import { ChibiFighter } from "@/components/battle/sprites/ChibiFighter";
import { MascotSvg } from "@/components/layout/MascotSvg";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { dataMeta, getGrammarByLevel, getLessonsByLevel } from "@/data";
import { LEVELS, SITE_NAME } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const user = await getCurrentUser();
  const forbidden = searchParams?.error === "forbidden";

  return (
    <div className="space-y-10">
      {forbidden ? (
        <Card className="bg-rose-100 text-sm font-bold text-zinc-950">
          ⚠️ Bạn không có quyền truy cập trang Quản trị (Admin). Hãy thêm email Gmail của bạn vào{" "}
          <code>ADMIN_EMAILS</code> trong <code>.env.local</code> rồi đăng nhập lại.
        </Card>
      ) : null}

      {/* Hero */}
      <section className="neo-card relative overflow-hidden p-6 sm:p-8">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-accent">Chuẩn CEFR-J · CMUdict · WordNet</Badge>
              <Badge className="bg-emerald-300">Miễn phí bài 1 mọi cấp</Badge>
            </div>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
              Học tiếng Anh từ <span className="highlight-pill">con số 0</span> đến{" "}
              <span className="highlight-pill">IELTS 6.5</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {SITE_NAME} kết hợp lộ trình từ vựng & ngữ pháp A1 → B2, bảng 44 âm IPA có phát âm chuẩn, ôn tập lặp lại
              ngắt quãng SRS, từ điển {dataMeta.dictionary.total.toLocaleString("vi-VN")} từ CEFR và chế độ Đấu trí phản
              xạ.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/roadmap" className="neo-btn bg-ink px-5 py-3 text-sm text-card">
                Bắt đầu theo lộ trình →
              </Link>
              <Link href="/lessons/a1-01" className="neo-btn bg-accent px-5 py-3 text-sm text-zinc-950">
                Học thử A1 Bài 1 ngay
              </Link>
              {!user ? (
                <Link href="/login" className="neo-btn bg-card px-5 py-3 text-sm">
                  Đăng nhập bằng Gmail
                </Link>
              ) : null}
            </div>
          </div>

          <div className="hidden flex-col items-center gap-2 md:flex">
            <MascotSvg className="h-32 w-32" />
            <span className="rounded-xl border-2 border-ink bg-paper px-3 py-1 text-xs font-bold">
              {dataMeta.lessons} bài từ · {dataMeta.grammarTopics} ngữ pháp
            </span>
          </div>
        </div>
      </section>

      {/* Banner Đấu trí từ vựng */}
      <section>
        <Link href="/battle">
          <Card
            interactive
            className="flex flex-col items-start justify-between gap-4 bg-gradient-to-r from-rose-500 to-amber-500 text-white sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-950">
                  ⚔️ MỚI · ARENA
                </span>
                <span className="text-xs font-semibold">Phản xạ tốc độ cao</span>
              </div>
              <h2 className="text-2xl font-bold sm:text-3xl">Đấu trí từ vựng — Trả lời nhanh, tung đòn mạnh!</h2>
              <p className="text-sm text-white/95">
                Chọn bản đồ A1–B2 và 4 nhân vật hoạt ảnh (Kỵ sĩ, Chiến binh rìu, Sát thủ, Pháp sư) — trả lời đúng để
                lao lên tung tuyệt chiêu!
              </p>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="flex items-center -space-x-2">
                {BATTLE_HEROES.map((h) => (
                  <div
                    key={h.id}
                    className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 border-ink bg-[#FAF6EE] shadow-neo-sm"
                  >
                    <ChibiFighter heroId={h.id} state="idle" facing="right" className="h-12 w-12" />
                  </div>
                ))}
              </div>
              <span className="neo-btn shrink-0 bg-white px-5 py-2.5 text-sm text-zinc-950">Vào đấu trường →</span>
            </div>
          </Card>
        </Link>
      </section>

      {/* 4 cấp độ CEFR A1 -> B2 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              <span className="highlight-pill">Khoá học chuẩn CEFR</span>
            </h2>
            <p className="mt-1 text-sm text-muted">4 chặng rõ ràng đưa bạn từ mất gốc lên trình độ IELTS 6.5</p>
          </div>
          <Link href="/roadmap" className="text-sm font-bold underline">
            Xem lộ trình chi tiết →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEVELS.map((info) => {
            const levelLessons = getLessonsByLevel(info.id);
            const levelGrammar = getGrammarByLevel(info.id);
            const wordTotal = levelLessons.reduce((sum, l) => sum + l.words.length, 0);

            return (
              <Link key={info.id} href={`/courses/${info.id.toLowerCase()}`}>
                <Card interactive className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className={info.badgeClass}>{info.id}</Badge>
                      <span className="text-xs font-bold text-muted">IELTS {info.ielts}</span>
                    </div>
                    <h3 className="text-xl font-bold">{info.name}</h3>
                    <p className="text-xs leading-relaxed text-muted">{info.description}</p>
                  </div>

                  <div className="flex items-center justify-between border-t-2 border-ink/10 pt-3 text-xs font-bold">
                    <span>
                      {levelLessons.length} bài ({wordTotal} từ) · {levelGrammar.length} ngữ pháp
                    </span>
                    <span>→</span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Công cụ bổ trợ */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold sm:text-3xl">Công cụ luyện tập toàn diện</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/pronunciation",
              icon: "🗣️",
              title: "Bảng 44 âm IPA",
              desc: "Hướng dẫn khẩu hình tiếng Việt + phát âm mẫu xác thực từ CMUdict.",
            },
            {
              href: "/dictionary",
              icon: "📚",
              title: "Từ điển 7.900+ từ",
              desc: "Lọc theo cấp độ A1–B2, từ loại, phiên âm IPA và định nghĩa WordNet.",
            },
            {
              href: "/review",
              icon: "🧠",
              title: "Ôn tập SRS 5 hộp",
              desc: "Tự động nhắc lại đúng thời điểm trước khi bạn quên từ.",
            },
            {
              href: "/grammar",
              icon: "📐",
              title: "12 chủ điểm Ngữ pháp",
              desc: "Bảng công thức dễ hiểu, lỗi hay gặp của người Việt và 72 câu trắc nghiệm.",
            },
          ].map((tool) => (
            <Link key={tool.href} href={tool.href}>
              <Card interactive className="h-full space-y-2">
                <span className="text-3xl">{tool.icon}</span>
                <h3 className="text-lg font-bold">{tool.title}</h3>
                <p className="text-xs leading-relaxed text-muted">{tool.desc}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
