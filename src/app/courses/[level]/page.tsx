import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseLessonsGrid } from "@/components/courses/CourseLessonsGrid";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getGrammarByLevel, getLessonsByLevel } from "@/data";
import { LEVEL_IDS, getLevelInfo } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import type { CefrLevel } from "@/types/content";

export const dynamic = "force-dynamic";

function parseLevel(raw: string): CefrLevel | null {
  const upper = raw.toUpperCase();
  return LEVEL_IDS.includes(upper as CefrLevel) ? (upper as CefrLevel) : null;
}

export function generateMetadata({ params }: { params: { level: string } }): Metadata {
  const level = parseLevel(params.level);
  if (!level) return { title: "Không tìm thấy khoá học" };
  const info = getLevelInfo(level);
  return { title: `Khoá ${info.id} — ${info.name}` };
}

export default async function CourseLevelPage({ params }: { params: { level: string } }) {
  const level = parseLevel(params.level);
  if (!level) notFound();

  const info = getLevelInfo(level);
  const levelLessons = getLessonsByLevel(level);
  const levelGrammar = getGrammarByLevel(level);
  const user = await getCurrentUser();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/roadmap" className="text-sm font-semibold hover:underline">
              ← Lộ trình
            </Link>
            <Badge className={info.badgeClass}>{info.id}</Badge>
            <Badge className="bg-paper">IELTS {info.ielts}</Badge>
          </div>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Khoá {info.id} — {info.name}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{info.description}</p>
        </div>

        <div className="flex gap-2">
          {LEVEL_IDS.map((l) => (
            <Link
              key={l}
              href={`/courses/${l.toLowerCase()}`}
              className={`neo-btn px-3 py-1.5 text-xs ${l === level ? "bg-ink text-card" : "bg-card text-ink"}`}
            >
              {l}
            </Link>
          ))}
        </div>
      </div>

      {/* Từ vựng */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">1. Từ vựng theo chủ đề ({levelLessons.length} bài)</h2>
        <CourseLessonsGrid
          isSignedIn={Boolean(user)}
          lessons={levelLessons.map((l) => ({
            id: l.id,
            title: l.title,
            titleEn: l.titleEn,
            icon: l.icon,
            wordCount: l.words.length,
          }))}
        />
      </section>

      {/* Ngữ pháp cùng cấp độ */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">2. Ngữ pháp trọng tâm {info.id} ({levelGrammar.length} chuyên đề)</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {levelGrammar.map((topic) => (
            <Link key={topic.slug} href={`/grammar/${topic.slug}`}>
              <Card interactive className="flex h-full flex-col justify-between gap-3">
                <div>
                  <Badge className={info.badgeClass}>Bài {topic.order}</Badge>
                  <h3 className="mt-2 text-lg font-bold">{topic.title}</h3>
                  <p className="text-xs text-muted">{topic.titleEn}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{topic.summary}</p>
                </div>
                <p className="text-xs font-bold text-ink">Học + {topic.exercises.length} câu bài tập →</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
