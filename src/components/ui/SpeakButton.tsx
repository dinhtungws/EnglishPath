"use client";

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

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakEnglish(text, { accent, rate });
      }}
      title={`Nghe phát âm: ${text}`}
      aria-label={`Nghe phát âm ${text}`}
      className={cn(
        "neo-surface inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-ink bg-card px-2.5 py-1.5 text-sm font-semibold text-ink shadow-neo-sm transition hover:bg-accent/30 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
        className,
      )}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinejoin="round" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" strokeLinecap="round" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" strokeLinecap="round" />
      </svg>
      {label ? <span>{label}</span> : null}
    </button>
  );
}
