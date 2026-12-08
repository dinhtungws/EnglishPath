import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getGrammarByLevel, grammarTopics } from "@/data";
import { LEVELS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Ngữ pháp tiếng Anh A1–B2",
};

export default function GrammarIndexPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Ngữ pháp cốt lõi</span> A1 → B2
        </h1>
        <p className="mt-2 text-sm text-muted">
          {grammarTopics.length} chuyên đề ngữ pháp nền tảng từ A1 đến B2, tăng dần độ sâu theo từng cấp độ kèm bài tập chấm điểm tức thì.
        </p>
      </div>

      {LEVELS.map((info) => {
        const topics = getGrammarByLevel(info.id);
        return (
          <section key={info.id} className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge className={info.badgeClass}>{info.id}</Badge>
              <h2 className="text-2xl font-bold">{info.name}</h2>
            </div>

            <div className="motion-stagger grid gap-4 md:grid-cols-3">
              {topics.map((topic) => (
                <Link key={topic.slug} href={`/grammar/${topic.slug}`}>
                  <Card interactive className="flex h-full flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-muted">Chuyên đề #{topic.order}</p>
                      <h3 className="mt-1 text-xl font-bold">{topic.title}</h3>
                      <p className="text-xs italic text-muted">{topic.titleEn}</p>
                      <p className="mt-2 text-sm text-muted">{topic.summary}</p>
                    </div>
                    <div className="flex items-center justify-between border-t-2 border-ink/10 pt-2 text-xs font-bold">
                      <span>{topic.exercises.length} câu thực hành</span>
                      <span>
                        Vào học <span className="arrow-nudge">→</span>
                      </span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
