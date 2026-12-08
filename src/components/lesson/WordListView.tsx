"use client";

import { useProgress } from "@/components/providers/ProgressProvider";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { posLabel } from "@/lib/utils";
import type { VocabWord } from "@/types/content";

interface WordListViewProps {
  words: VocabWord[];
}

export function WordListView({ words }: WordListViewProps) {
  const { progress } = useProgress();

  return (
    <div className="motion-stagger grid gap-4 md:grid-cols-2">
      {words.map((item) => {
        const card = progress.words[item.id];
        const box = card?.box ?? 0;

        return (
          <Card
            key={item.id}
            className="flex flex-col justify-between gap-3 hover:-translate-y-0.5 hover:shadow-neo-lg"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold">{item.word}</h3>
                    <Badge className="bg-paper">{posLabel(item.pos)}</Badge>
                    {item.cefr ? <Badge className="bg-accent/70">{item.cefr}</Badge> : null}
                  </div>
                  {item.ipa ? (
                    <p className="mt-0.5 font-mono text-sm text-muted">/{item.ipa}/</p>
                  ) : null}
                </div>
                <SpeakButton text={item.word} />
              </div>

              <p className="mt-2 text-base font-semibold text-ink">{item.vi}</p>
              {item.definition ? (
                <p className="mt-1 text-xs italic text-muted">{item.definition}</p>
              ) : null}
            </div>

            <div className="rounded-xl border-2 border-ink/20 bg-paper p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-ink">{item.example}</p>
                  <p className="mt-0.5 text-xs text-muted">{item.exampleVi}</p>
                </div>
                <SpeakButton text={item.example} className="shrink-0 px-2 py-1" />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span>Mức ghi nhớ SRS: hộp {box}/5</span>
                {card ? <span>Đúng {card.correct}/{card.seen}</span> : <span>Chưa luyện</span>}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
