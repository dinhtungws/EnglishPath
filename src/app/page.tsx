import Link from "next/link";
import { BATTLE_HEROES } from "@/components/battle/battle-data";
import { LearnerQuickBar } from "@/components/home/LearnerQuickBar";
import { MascotSvg } from "@/components/layout/MascotSvg";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  BookOpenIcon,
  BrainIcon,
  GrammarIcon,
  SparklesIcon,
  SwordsIcon,
  VolumeIcon,
} from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { dataMeta, getGrammarByLevel, getLessonsByLevel } from "@/data";
import { LEVELS, SITE_NAME } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import type { CefrLevel } from "@/types/content";

export const dynamic = "force-dynamic";

const LEVEL_EUROPE_THEME: Record<CefrLevel, { landmark: string; bar: string }> = {
  A1: { landmark: "Làng Cổ Cotswolds", bar: "from-emerald-400 to-teal-500" },
  A2: { landmark: "Big Ben & London", bar: "from-sky-400 to-blue-600" },
  B1: { landmark: "Thư Viện Oxford", bar: "from-amber-400 to-orange-500" },
  B2: { landmark: "Thành Cổ Alps", bar: "from-indigo-500 to-violet-600" },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const user = await getCurrentUser();
  const forbidden = searchParams?.error === "forbidden";
  const totalGrammarQuestions = LEVELS.reduce(
    (sum, lvl) => sum + getGrammarByLevel(lvl.id).reduce((acc, topic) => acc + topic.exercises.length, 0),
    0,
  );

  return (
    <div className="space-y-8 sm:space-y-10">
      {forbidden ? (
        <Card className="bg-rose-100 text-sm font-bold text-zinc-950">
          Bạn không có quyền truy cập trang Quản trị (Admin). Hãy thêm email Gmail của bạn vào{" "}
          <code>ADMIN_EMAILS</code> trong biến môi trường rồi đăng nhập lại.
        </Card>
      ) : null}

      {/* Hero Editorial Card */}
      <section className="neo-card relative overflow-hidden p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-indigo-400/15 blur-2xl"
        />

        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="motion-stagger space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="inline-flex items-center gap-1.5 bg-accent">
                <SparklesIcon className="h-3.5 w-3.5" />
                Chuẩn CEFR-J · CMUdict · WordNet
              </Badge>
              <Badge className="bg-emerald-300">Miễn phí bài 1 mọi cấp</Badge>
            </div>
            <h1 className="text-3xl font-bold leading-[1.15] sm:text-5xl">
              Học tiếng Anh chuẩn từ <span className="highlight-pill motion-highlight-pop">A1</span> đến{" "}
              <span className="highlight-pill motion-highlight-pop">B2</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {SITE_NAME} kết hợp lộ trình <strong>{dataMeta.lessons} bài từ vựng</strong> &amp;{" "}
              <strong>{dataMeta.grammarTopics} chủ điểm ngữ pháp</strong> A1 → B2, bảng 44 âm IPA có phát âm chuẩn, ôn
              tập lặp lại ngắt quãng SRS, từ điển {dataMeta.dictionary.total.toLocaleString("vi-VN")} từ và Đấu trường
              Sprite-Stacking 3D phong cách Châu Âu.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 sm:gap-3">
              <Link href="/roadmap" className="group neo-btn min-h-[46px] bg-ink px-5 py-2.5 text-sm text-card">
                Bắt đầu theo lộ trình <span className="arrow-nudge">→</span>
              </Link>
              <Link href="/battle" className="neo-btn min-h-[46px] bg-brand px-5 py-2.5 text-sm text-white">
                <SwordsIcon className="h-4 w-4" />
                Vào Đấu trường 3D
              </Link>
              {!user ? (
                <Link href="/login" className="neo-btn min-h-[46px] bg-card px-4 py-2.5 text-sm">
                  Đăng nhập Google
                </Link>
              ) : null}
            </div>
          </div>

          <div className="hidden flex-col items-center gap-2.5 md:flex">
            <div className="flex h-36 w-36 items-center justify-center rounded-3xl border-2 border-ink bg-paper shadow-neo">
              <MascotSvg float className="h-28 w-28 drop-shadow-[3px_4px_0_rgb(var(--c-ink))]" />
            </div>
            <span className="rounded-xl border-2 border-ink bg-accent/85 px-3 py-1 text-xs font-bold text-zinc-950 shadow-neo-sm">
              {dataMeta.lessons} bài từ · {dataMeta.grammarTopics} ngữ pháp
            </span>
          </div>
        </div>
      </section>

      {/* Thanh tóm tắt tiến độ cá nhân (Live Streak / XP / SRS 1 chạm) */}
      <Reveal delayMs={25}>
        <LearnerQuickBar totalLessons={dataMeta.lessons} />
      </Reveal>

      {/* Banner Đấu trường Sprite-Stacking 3D Châu Âu */}
      <Reveal delayMs={45}>
        <section>
          <Link href="/battle" className="group block">
            <Card
              interactive
              className="banner-sheen flex flex-col items-start justify-between gap-5 bg-gradient-to-r from-indigo-700 via-rose-600 to-amber-500 text-white sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-950 shadow-neo-sm">
                    <SwordsIcon className="h-3.5 w-3.5 text-rose-600" />
                    SPRITE STACK 3D · ARENA
                  </span>
                  <span className="text-xs font-semibold text-amber-100">Đấu máy &amp; PvP 1v1 Leo Rank Elo</span>
                </div>
                <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                  Đấu trí từ vựng — Đáp nhanh trước, tung chiêu 3D!
                </h2>
                <p className="max-w-xl text-sm text-white/95">
                  Khám phá 4 bản đồ Châu Âu sống động (Cotswolds, Big Ben, Oxford, Thành Cổ Alps) và 4 anh hùng
                  Sprite-Stacking xoay 360° siêu sắc nét.
                </p>
              </div>
              <div className="flex w-full flex-row items-center justify-between gap-3 sm:w-auto sm:flex-col sm:items-end">
                <div className="flex items-center -space-x-2.5">
                  {BATTLE_HEROES.map((h, i) => (
                    <div
                      key={h.id}
                      style={{ transitionDelay: `${i * 35}ms` }}
                      className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-ink bg-[#FAF6EE] p-1 shadow-neo-sm transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:scale-105"
                    >
                      <img
                        src={`/sprites/stacked/portraits/${h.id}.png`}
                        alt={h.name}
                        width={48}
                        height={48}
                        style={{ imageRendering: "pixelated" }}
                        className="h-12 w-12 object-contain"
                      />
                    </div>
                  ))}
                </div>
                <span className="neo-btn min-h-[44px] shrink-0 bg-white px-5 py-2 text-sm text-zinc-950">
                  Vào đấu trường <span className="arrow-nudge">→</span>
                </span>
              </div>
            </Card>
          </Link>
        </section>
      </Reveal>

      {/* 4 cấp độ CEFR A1 -> B2 */}
      <Reveal delayMs={65}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">
                <span className="highlight-pill">Khoá học chuẩn CEFR</span>
              </h2>
              <p className="mt-1.5 text-sm text-muted">4 chặng rõ ràng nâng cấp dần từ nền tảng A1 đến vững vàng B2</p>
            </div>
            <Link href="/roadmap" className="group inline-flex min-h-[36px] items-center gap-1 text-sm font-bold underline">
              Xem lộ trình chi tiết <span className="arrow-nudge">→</span>
            </Link>
          </div>

          <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LEVELS.map((info) => {
              const levelLessons = getLessonsByLevel(info.id);
              const levelGrammar = getGrammarByLevel(info.id);
              const wordTotal = levelLessons.reduce((sum, l) => sum + l.words.length, 0);
              const theme = LEVEL_EUROPE_THEME[info.id];

              return (
                <Link key={info.id} href={`/courses/${info.id.toLowerCase()}`} className="group block h-full">
                  <Card interactive className="flex h-full flex-col justify-between overflow-hidden p-0">
                    <div className={`h-2.5 w-full border-b-2 border-ink bg-gradient-to-r ${theme.bar}`} />
                    <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge className={info.badgeClass}>{info.id}</Badge>
                          <span className="text-[11px] font-bold text-muted">{theme.landmark}</span>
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
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Công cụ bổ trợ (SVG icon đồng nhất chuẩn UI/UX Pro Max) */}
      <Reveal delayMs={85}>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Công cụ luyện tập toàn diện</h2>
          <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                href: "/pronunciation",
                Icon: VolumeIcon,
                iconBg: "bg-sky-200 text-sky-950",
                title: "Bảng 44 âm IPA",
                desc: "Hướng dẫn khẩu hình tiếng Việt + phát âm mẫu xác thực từ CMUdict.",
              },
              {
                href: "/dictionary",
                Icon: BookOpenIcon,
                iconBg: "bg-amber-200 text-amber-950",
                title: `Từ điển ${dataMeta.dictionary.total.toLocaleString("vi-VN")} từ`,
                desc: "Lọc theo cấp độ A1–B2, từ loại, phiên âm IPA và định nghĩa WordNet.",
              },
              {
                href: "/review",
                Icon: BrainIcon,
                iconBg: "bg-emerald-200 text-emerald-950",
                title: "Ôn tập SRS 5 hộp",
                desc: "Tự động nhắc lại đúng thời điểm trước khi bạn quên từ vựng.",
              },
              {
                href: "/grammar",
                Icon: GrammarIcon,
                iconBg: "bg-indigo-200 text-indigo-950",
                title: `${dataMeta.grammarTopics} chủ điểm Ngữ pháp`,
                desc: `Bảng công thức dễ hiểu, lỗi hay gặp của người Việt và ${totalGrammarQuestions} câu trắc nghiệm.`,
              },
            ].map(({ href, Icon, iconBg, title, desc }) => (
              <Link key={href} href={href} className="group block h-full">
                <Card interactive className="flex h-full flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <span
                      className={`icon-hop inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink shadow-neo-sm ${iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold">{title}</h3>
                      <p className="text-xs leading-relaxed text-muted">{desc}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                    Khám phá <span className="arrow-nudge">→</span>
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
