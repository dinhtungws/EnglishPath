"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/utils";
import type { PhoneticSound } from "@/types/content";

interface IpaBoardProps {
  sounds: PhoneticSound[];
}

const GROUPS: Array<{ id: PhoneticSound["type"]; title: string; subtitle: string; color: string }> = [
  { id: "vowel", title: "12 Nguyên âm đơn (Monophthongs)", subtitle: "Âm dài có dấu ː, âm ngắn phát âm gọn", color: "bg-amber-200" },
  { id: "diphthong", title: "8 Nguyên âm đôi (Diphthongs)", subtitle: "Trượt miệng từ nguyên âm đầu sang nguyên âm sau", color: "bg-sky-200" },
  { id: "consonant", title: "24 Phụ âm (Consonants)", subtitle: "Phân biệt hữu thanh (rung cổ họng) và vô thanh", color: "bg-emerald-200" },
];

export function IpaBoard({ sounds }: IpaBoardProps) {
  const [active, setActive] = useState<PhoneticSound>(sounds[0]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Bảng 44 âm */}
      <div className="space-y-6">
        {GROUPS.map((group) => {
          const items = sounds.filter((s) => s.type === group.id);
          return (
            <section key={group.id} className="space-y-3">
              <div>
                <h2 className="text-xl font-bold">{group.title}</h2>
                <p className="text-xs text-muted">{group.subtitle}</p>
              </div>
              <div className="motion-stagger grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {items.map((sound) => {
                  const selected = active?.symbol === sound.symbol;
                  return (
                    <button
                      key={sound.symbol}
                      type="button"
                      onClick={() => setActive(sound)}
                      className={cn(
                        "neo-surface flex flex-col items-center rounded-xl border-2 border-ink p-2.5 text-center active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
                        selected
                          ? "motion-pop -translate-y-0.5 bg-ink text-card shadow-neo"
                          : `${group.color} text-zinc-950 shadow-neo-sm hover:-translate-x-[1px] hover:-translate-y-1 hover:shadow-neo`,
                      )}
                    >
                      <span className="font-mono text-2xl font-bold">/{sound.symbol}/</span>
                      <span className={cn("mt-1 text-xs", selected ? "text-zinc-200" : "text-zinc-800")}>
                        {sound.examples[0]?.word}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bảng chi tiết âm đang chọn */}
      {active ? (
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card key={active.symbol} className="motion-panel-in space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-4xl font-bold">/{active.symbol}/</span>
              <div className="flex flex-wrap gap-1.5">
                <Badge className="bg-accent/80">{active.group}</Badge>
                {active.voiced !== null ? (
                  <Badge className={active.voiced ? "bg-emerald-300" : "bg-paper"}>
                    {active.voiced ? "Hữu thanh" : "Vô thanh"}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="rounded-xl border-2 border-ink/20 bg-paper p-3 text-sm leading-relaxed">
              <p className="text-xs font-bold uppercase text-muted">Cách đặt khẩu hình</p>
              <p className="mt-1">{active.tipVi}</p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-muted">Từ ví dụ (nhấn loa để nghe)</p>
              {active.examples.map((ex) => (
                <div
                  key={ex.word}
                  className="neo-surface flex items-center justify-between rounded-xl border-2 border-ink bg-paper px-3 py-2 hover:-translate-y-0.5 hover:shadow-neo-sm"
                >
                  <div>
                    <p className="font-bold">{ex.word}</p>
                    {ex.ipa ? <p className="font-mono text-xs text-muted">/{ex.ipa}/</p> : null}
                  </div>
                  <SpeakButton text={ex.word} />
                </div>
              ))}
            </div>
          </Card>
        </aside>
      ) : null}
    </div>
  );
}
