import type { Metadata } from "next";
import { ProgressDashboard } from "@/components/progress/ProgressDashboard";
import { allLessonWords, getLessonsByLevel, grammarTopics, lessons } from "@/data";
import { LEVEL_IDS } from "@/lib/constants";
import { getCurrentUser } from "@/server/auth/session";
import type { CefrLevel } from "@/types/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tiến độ học tập",
};

export default async function ProgressPage() {
  const user = await getCurrentUser();
  const lessonIdsByLevel = Object.fromEntries(
    LEVEL_IDS.map((level) => [level, getLessonsByLevel(level).map((l) => l.id)]),
  ) as Record<CefrLevel, string[]>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Tiến độ học tập</span>
        </h1>
        <p className="mt-2 text-sm text-muted">Theo dõi XP, chuỗi ngày học, từ đã thuộc và biểu đồ luyện tập 16 tuần.</p>
      </div>
      <ProgressDashboard
        lessonIdsByLevel={lessonIdsByLevel}
        totalWords={allLessonWords.length}
        totalLessons={lessons.length}
        totalGrammar={grammarTopics.length}
        isSignedIn={Boolean(user)}
      />
    </div>
  );
}
