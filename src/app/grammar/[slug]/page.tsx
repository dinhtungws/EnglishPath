import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GrammarExerciseRunner } from "@/components/grammar/GrammarExerciseRunner";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { getGrammarTopic, grammarTopics } from "@/data";
import { getLevelInfo } from "@/lib/constants";

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const topic = getGrammarTopic(params.slug);
  if (!topic) return { title: "Không tìm thấy bài ngữ pháp" };
  return { title: `${topic.level} · ${topic.title}` };
}

export default function GrammarDetailPage({ params }: { params: { slug: string } }) {
  const topic = getGrammarTopic(params.slug);
  if (!topic) notFound();

  const levelInfo = getLevelInfo(topic.level);
  const idx = grammarTopics.findIndex((t) => t.slug === topic.slug);
  const nextTopic = idx >= 0 ? grammarTopics[idx + 1] : undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link href="/grammar" className="font-semibold hover:underline">
              ← Tất cả ngữ pháp
            </Link>
            <Badge className={levelInfo.badgeClass}>{topic.level}</Badge>
            <span className="text-muted">Chuyên đề #{topic.order}</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{topic.title}</h1>
          <p className="text-sm italic text-muted">{topic.titleEn}</p>
          <p className="mt-2 text-sm text-ink">{topic.summary}</p>
        </div>

        {nextTopic ? (
          <Link href={`/grammar/${nextTopic.slug}`} className="neo-btn bg-card px-4 py-2 text-sm">
            Bài tiếp: {nextTopic.title} →
          </Link>
        ) : null}
      </div>

      {/* Các mục lý thuyết */}
      {topic.sections.map((section) => (
        <Card key={section.heading} className="space-y-4">
          <h2 className="text-2xl font-bold">{section.heading}</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{section.body}</p>

          {section.table ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse overflow-hidden rounded-xl border-2 border-ink text-left text-sm">
                <thead className="bg-accent/70 text-zinc-950">
                  <tr>
                    {section.table.headers.map((header) => (
                      <th key={header} className="border border-ink px-3 py-2 font-bold">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-paper">
                  {section.table.rows.map((row, rowIdx) => (
                    <tr key={rowIdx}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} className="border border-ink/40 px-3 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {section.examples && section.examples.length > 0 ? (
            <div className="space-y-2">
              {section.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 rounded-xl border-2 border-ink/20 bg-paper p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{ex.en}</p>
                    <p className="text-xs text-muted">{ex.vi}</p>
                  </div>
                  <SpeakButton text={ex.en} className="shrink-0" />
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      ))}

      {/* Lỗi thường gặp */}
      {topic.tips.length > 0 ? (
        <Card className="space-y-2 bg-amber-50 text-zinc-950">
          <h2 className="text-xl font-bold">💡 Lưu ý & lỗi người Việt hay gặp</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {topic.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Bài tập tương tác */}
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Thực hành nhanh ({topic.exercises.length} câu)</h2>
        <GrammarExerciseRunner slug={topic.slug} exercises={topic.exercises} />
      </section>
    </div>
  );
}
