import Link from "next/link";
import { BATTLE_HEROES } from "@/components/battle/battle-data";
import { ChibiFighter } from "@/components/battle/sprites/ChibiFighter";
import { MascotSvg } from "@/components/layout/MascotSvg";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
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
          <div className="motion-stagger space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-accent">Chuẩn CEFR-J · CMUdict · WordNet</Badge>
              <Badge className="bg-emerald-300">Miễn phí bài 1 mọi cấp</Badge>
            </div>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
              Học tiếng Anh chuẩn từ <span className="highlight-pill motion-highlight-pop">A1</span> đến{" "}
              <span className="highlight-pill motion-highlight-pop">B2</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {SITE_NAME} kết hợp lộ trình từ vựng & ngữ pháp A1 → B2, bảng 44 âm IPA có phát âm chuẩn, ôn tập lặp lại
              ngắt quãng SRS, từ điển {dataMeta.dictionary.total.toLocaleString("vi-VN")} từ CEFR và chế độ Đấu trí phản
              xạ.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/roadmap" className="group neo-btn bg-ink px-5 py-3 text-sm text-card">
                Bắt đầu theo lộ trình <span className="arrow-nudge">→</span>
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
            <MascotSvg float className="h-32 w-32 drop-shadow-[3px_4px_0_rgb(var(--c-ink))]" />
            <span className="rounded-xl border-2 border-ink bg-paper px-3 py-1 text-xs font-bold shadow-neo-sm">
              {dataMeta.lessons} bài từ · {dataMeta.grammarTopics} ngữ pháp
            </span>
          </div>
        </div>
      </section>

      {/* Banner Đấu trí từ vựng */}
      <Reveal delayMs={40}>
        <section>
          <Link href="/battle" className="block">
            <Card
              interactive
              className="banner-sheen flex flex-col items-start justify-between gap-4 bg-gradient-to-r from-rose-500 to-amber-500 text-white sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-950 shadow-neo-sm">
                    ⚔️ MỚI · ARENA
                  </span>
                  <span className="text-xs font-semibold">Phản xạ tốc độ cao</span>
                </div>
                <h2 className="text-2xl font-bold sm:text-3xl">Đấu trí từ vựng — Trả lời nhanh, tung đòn mạnh!</h2>
                <p className="text-sm text-white/95">
                  Chọn 4 bản đồ 3D Châu Âu (Cotswolds, Big Ben, Oxford, Thành Cổ Alps) và 4 tướng Châu Âu — trả lời
                  đúng trước để giành quyền tấn công!
                </p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className="flex items-center -space-x-2">
                  {BATTLE_HEROES.map((h, i) => (
                    <div
                      key={h.id}
                      style={{ transitionDelay: `${i * 35}ms` }}
                      className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 border-ink bg-[#FAF6EE] shadow-neo-sm transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:scale-105"
                    >
                      <ChibiFighter heroId={h.id} state="idle" facing="right" className="h-12 w-12" />
                    </div>
                  ))}
                </div>
                <span className="neo-btn shrink-0 bg-white px-5 py-2.5 text-sm text-zinc-950">
                  Vào đấu trường <span className="arrow-nudge">→</span>
                </span>
              </div>
            </Card>
          </Link>
        </section>
      </Reveal>

      {/* 4 cấp độ CEFR A1 -> B2 */}
      <Reveal delayMs={60}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">
                <span className="highlight-pill">Khoá học chuẩn CEFR</span>
              </h2>
              <p className="mt-1 text-sm text-muted">4 chặng rõ ràng nâng cấp dần bài học từ A1 đến B2</p>
            </div>
            <Link href="/roadmap" className="group text-sm font-bold underline">
              Xem lộ trình chi tiết <span className="arrow-nudge">→</span>
            </Link>
          </div>

          <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                        <span className="text-xs font-bold text-muted">{info.cefrTag}</span>
                      </div>
                      <h3 className="text-xl font-bold">{info.name}</h3>
                      <p className="text-xs leading-relaxed text-muted">{info.description}</p>
                    </div>

                    <div className="flex items-center justify-between border-t-2 border-ink/10 pt-3 text-xs font-bold">
                      <span>
                        {levelLessons.length} bài ({wordTotal} từ) · {levelGrammar.length} ngữ pháp
                      </span>
                      <span className="arrow-nudge">→</span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Công cụ bổ trợ */}
      <Reveal delayMs={80}>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Công cụ luyện tập toàn diện</h2>
          <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                  <span className="icon-hop text-3xl">{tool.icon}</span>
                  <h3 className="text-lg font-bold">{tool.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">{tool.desc}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
