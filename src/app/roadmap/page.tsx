import type { Metadata } from "next";
import { RoadmapClient, type RoadmapLevelStats } from "@/components/roadmap/RoadmapClient";
import { getGrammarByLevel, getLessonsByLevel } from "@/data";
import { LEVEL_IDS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Lộ trình A1 → B2 (IELTS 6.5)",
};

export default function RoadmapPage() {
  const stats: RoadmapLevelStats[] = LEVEL_IDS.map((level) => {
    const levelLessons = getLessonsByLevel(level);
    const levelGrammar = getGrammarByLevel(level);
    return {
      level,
      lessonIds: levelLessons.map((l) => l.id),
      wordCount: levelLessons.reduce((sum, l) => sum + l.words.length, 0),
      grammarSlugs: levelGrammar.map((g) => g.slug),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Lộ trình học</span> từ A1 đến IELTS 6.5
        </h1>
        <p className="mt-2 text-sm text-muted">
          Đi lần lượt từng chặng: nắm phát âm IPA → hoàn thành từ vựng & ngữ pháp từng cấp độ → ôn SRS hằng ngày.
        </p>
      </div>
      <RoadmapClient stats={stats} />
    </div>
  );
}
