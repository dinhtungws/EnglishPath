"use client";

import { useEffect, useRef, useState } from "react";
import { useThemePrefs } from "@/components/providers/ThemeProvider";
import { speakEnglish } from "@/lib/speech";
import { cn } from "@/lib/utils";

interface SpeakButtonProps {
  text: string;
  rate?: number;
  label?: string;
  className?: string;
}

export function SpeakButton({ text, rate = 0.95, label, className }: SpeakButtonProps) {
  const { accent } = useThemePrefs();
  const [speaking, setSpeaking] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleSpeak() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSpeaking(true);
    const stop = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      setSpeaking(false);
    };
    speakEnglish(text, { accent, rate, onEnd: stop });
    // Fallback an toàn nếu trình duyệt không kích hoạt sự kiện onend
    const approxMs = Math.min(4500, Math.max(850, text.length * 85));
    timerRef.current = setTimeout(stop, approxMs);
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        handleSpeak();
      }}
      title={`Nghe phát âm: ${text}`}
      aria-label={`Nghe phát âm ${text}`}
      className={cn(
        "neo-surface inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-ink bg-card px-2.5 py-1.5 text-sm font-semibold text-ink shadow-neo-sm hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-accent/30 hover:shadow-neo active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
        speaking && "speak-active bg-accent/55 text-zinc-950",
        className,
      )}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
        <path className="speak-wave-1" d="M15.54 8.46a5 5 0 0 1 0 7.07" strokeLinecap="round" />
        <path className="speak-wave-2" d="M19.07 4.93a10 10 0 0 1 0 14.14" strokeLinecap="round" />
      </svg>
      {label ? <span>{label}</span> : null}
    </button>
  );
}
