"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { MinigameMode } from "./LessonMinigame";
import { BasketAsset, BearAsset, CroissantAsset, HarpAsset, StreetLampAsset, TulipAsset } from "./MinigameAssets";

interface Minigame25DStageProps {
  mode: MinigameMode;
  score: number;
  total: number;
  outcome: "correct" | "wrong" | null;
  stepKey: number;
}

/** Sân khấu 2.5D phong cách Châu Âu ấm áp cho 4 minigame của EnglishPath */
export function Minigame25DStage({ mode, score, total, outcome, stepKey }: Minigame25DStageProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [animState, setAnimState] = useState<"idle" | "correct" | "wrong">("idle");

  useEffect(() => {
    if (!outcome) {
      setAnimState("idle");
      return;
    }
    setAnimState(outcome);
    setBurstKey((k) => k + 1);
    const t = setTimeout(() => setAnimState("idle"), 1150);
    return () => clearTimeout(t);
  }, [outcome, stepKey, score]);

  const cappedTotal = Math.max(1, Math.min(total, 8));
  const filled = Math.min(score, cappedTotal);

  return (
    <div className="relative h-32 w-full overflow-hidden rounded-xl border-2 border-ink/80 bg-gradient-to-b from-[#FFF3DA] via-[#FFE6C7] to-[#F7C99B] shadow-inner dark:from-[#261E1A] dark:via-[#1F1815] dark:to-[#16110F]">
      <style>{`
        @keyframes bbBunArc {
          0% { transform: translate(0, 0) scale(0.75) rotate(0deg); opacity: 0; }
          18% { opacity: 1; }
          60% { transform: translate(115px, -38px) scale(1.12) rotate(14deg); opacity: 1; }
          100% { transform: translate(175px, 6px) scale(0.32) rotate(28deg); opacity: 0; }
        }
        @keyframes bbPandaBounce {
          0%, 100% { transform: translateY(0) scale(1, 1); }
          30% { transform: translateY(-6px) scale(0.96, 1.05); }
          60% { transform: translateY(2px) scale(1.06, 0.94); }
        }
        @keyframes bbPandaShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px) rotate(-3deg); }
          75% { transform: translateX(5px) rotate(3deg); }
        }
        @keyframes bbSteam {
          0% { transform: translateY(4px) scale(0.7); opacity: 0; }
          40% { opacity: 0.75; }
          100% { transform: translateY(-20px) scale(1.25); opacity: 0; }
        }
        @keyframes bbBambooGrow {
          0% { transform: scaleY(0.2); opacity: 0; }
          70% { transform: scaleY(1.1); opacity: 1; }
          100% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes bbStringVibe {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
        .bb-bun-arc { animation: bbBunArc 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .bb-panda-bounce { animation: bbPandaBounce 0.55s ease-in-out 2; transform-origin: bottom center; }
        .bb-panda-shake { animation: bbPandaShake 0.35s ease-in-out 2; transform-origin: bottom center; }
        .bb-steam { animation: bbSteam 2.2s ease-out infinite; }
        .bb-bamboo { animation: bbBambooGrow 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; transform-origin: bottom center; }
        .bb-string { animation: bbStringVibe 0.25s ease-in-out 4; }
      `}</style>

      {/* 1. TRẮC NGHIỆM: TIỆM BÁNH CHÂU ÂU - GẤU NÂU ĂN BÁNH SỪNG BÒ */}
      {mode === "quiz" ? (
        <div className="relative flex h-full w-full items-end justify-between overflow-hidden bg-gradient-to-b from-[#FFF4DE] via-[#FFE5C2] to-[#F3C89B] px-4 pb-2 dark:from-[#29201B] dark:via-[#211915] dark:to-[#18120F]">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-b from-[#D69E68] to-[#A6713E]" />
          <div className="pointer-events-none absolute bottom-0 left-1/2 h-8 w-32 -translate-x-1/2 rounded-t-md bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8]" />

          <div className="relative z-10 flex items-end">
            <BasketAsset className="h-[88px] w-[110px]" />
            {animState === "correct" ? (
              <div key={burstKey} className="bb-bun-arc pointer-events-none absolute left-12 top-3 z-30">
                <CroissantAsset className="h-9 w-12 drop-shadow-[0_5px_5px_rgba(0,0,0,0.2)]" />
              </div>
            ) : null}
          </div>

          <div className="relative z-10 flex items-end">
            {animState === "correct" ? (
              <span key={`bb-heart-${burstKey}`} className="bb-steam absolute -left-5 top-1 text-base font-extrabold text-brand">
                ♥ +1
              </span>
            ) : null}
            <BearAsset
              state={animState}
              className={cn(
                "h-[104px] w-[112px]",
                animState === "correct" && "bb-panda-bounce",
                animState === "wrong" && "bb-panda-shake",
              )}
            />
          </div>
        </div>
      ) : null}

      {/* 2. GÕ TỪ: PHỐ ĐÈN ĐƯỜNG LONDON */}
      {mode === "typing" ? (
        <div className="relative flex h-full w-full items-end justify-around overflow-hidden bg-gradient-to-b from-[#1E293B] via-[#312E81] to-[#4C1D95] px-3 pb-1">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-slate-800" />
          {Array.from({ length: cappedTotal }).map((_, i) => {
            const lit = i < filled;
            return (
              <div key={i} className="relative z-10 flex items-end">
                <StreetLampAsset
                  lit={lit}
                  className={cn("h-[96px] w-[52px] transition-transform", lit && i === filled - 1 && animState === "correct" && "scale-110")}
                />
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 3. ĐIỀN TỪ: VƯỜN HOA TULIP CHÂU ÂU */}
      {mode === "cloze" ? (
        <div className="relative flex h-full w-full items-end justify-around overflow-hidden bg-gradient-to-b from-[#E0F2FE] via-[#DCFCE7] to-[#A7F3D0] px-3 pb-1 dark:from-slate-900 dark:via-emerald-950/60 dark:to-stone-900">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-[repeating-linear-gradient(90deg,#BBF7D0_0_34px,#86EFAC_34px_36px)] opacity-80" />
          {Array.from({ length: cappedTotal }).map((_, i) => {
            const grown = i < filled;
            const h = 76 + (i % 3) * 14;
            return (
              <div key={i} className="relative z-10 flex items-end justify-center" style={{ width: 52 }}>
                {grown ? (
                  <div className="bb-bamboo" style={{ height: h }}>
                    <TulipAsset height={h} variant={i} />
                  </div>
                ) : (
                  <div className="mb-1 h-2 w-5 rounded-full bg-emerald-700/40" />
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* 4. NGHE GHÉP CÂU: ĐÀN HẠC CHÂU ÂU */}
      {mode === "listen" ? (
        <div className="relative flex h-full w-full items-center justify-between overflow-hidden bg-gradient-to-b from-[#EEF2FF] via-[#FDF2F8] to-[#FEF3C7] px-3 dark:from-indigo-950/60 dark:via-slate-900 dark:to-amber-950/40">
          <HarpAsset vibrate={animState === "correct"} className="h-[104px] w-[72%] drop-shadow-[0_4px_4px_rgba(0,0,0,0.18)]" />
          <div className="flex w-[28%] flex-col items-center">
            <span className={cn("text-2xl", animState === "correct" && "bb-steam")}>🎶</span>
            <span className="text-[11px] font-bold text-brand">{score} giai điệu</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
