import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max: number;
  className?: string;
  barClass?: string;
}

export function ProgressBar({ value, max, className, barClass = "bg-good" }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={cn("h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-paper", className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-r-full transition-[width] duration-500 ease-out",
          pct > 0 && "progress-sheen",
          barClass,
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
