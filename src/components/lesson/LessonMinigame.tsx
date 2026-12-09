"use client";

import { Minigame25DStage } from "./Minigame25DStage";

export type MinigameMode = "quiz" | "typing" | "cloze" | "listen";

interface LessonMinigameProps {
  mode: MinigameMode;
  score: number;
  total: number;
  outcome: "correct" | "wrong" | null;
  stepKey: number;
}

const META: Record<MinigameMode, { title: string; unit: string; badge: string; hint: string }> = {
  quiz: {
    title: "Gấu Nâu ăn bánh sừng bò",
    unit: "bánh",
    badge: "🥐",
    hint: "Trả lời đúng để tặng bánh sừng bò nóng hổi cho Gấu Nâu",
  },
  typing: {
    title: "Thắp sáng đèn đường London",
    unit: "đèn",
    badge: "🕯️",
    hint: "Mỗi từ gõ đúng sẽ thắp sáng thêm 1 cây đèn đường cổ điển",
  },
  cloze: {
    title: "Trồng vườn hoa Tulip Châu Âu",
    unit: "bông hoa",
    badge: "🌷",
    hint: "Mỗi câu điền đúng sẽ nở thêm 1 bông hoa Tulip rực rỡ",
  },
  listen: {
    title: "Gảy đàn Hạc Châu Âu",
    unit: "giai điệu",
    badge: "🎻",
    hint: "Ghép đúng câu để gảy 5 dây đàn Hạc ngân vang",
  },
};

export function LessonMinigame({ mode, score, total, outcome, stepKey }: LessonMinigameProps) {
  const info = META[mode];

  return (
    <div className="neo-card relative overflow-hidden rounded-2xl px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-ink bg-accent text-xs">
            {info.badge}
          </span>
          <span className="font-display font-bold text-ink">{info.title}</span>
        </div>
        <span className="rounded-full border border-ink bg-paper px-2.5 py-0.5 font-bold text-brand">
          {score} {info.unit}
        </span>
      </div>

      <Minigame25DStage mode={mode} score={score} total={total} outcome={outcome} stepKey={stepKey} />

      <p className="mt-1.5 text-center text-[11px] font-medium text-muted">
        {outcome === "correct" ? "✨ Tuyệt vời! +1 " + info.unit : outcome === "wrong" ? "Thử lại ở câu tiếp theo nhé!" : info.hint}
      </p>
    </div>
  );
}
