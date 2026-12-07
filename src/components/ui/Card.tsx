import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "neo-card p-5",
        interactive && "hover:-translate-y-0.5 hover:shadow-neo-lg cursor-pointer",
        className,
      )}
      {...props}
    />
  );
}
