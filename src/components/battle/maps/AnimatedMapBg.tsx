"use client";

import type { CefrLevel } from "@/types/content";
import { ForestRuinsMap } from "./ForestRuinsMap";
import { GrandLibraryMap } from "./GrandLibraryMap";
import { HarborPierMap } from "./HarborPierMap";
import { StarlightCitadelMap } from "./StarlightCitadelMap";

interface AnimatedMapBgProps {
  level: CefrLevel;
  className?: string;
}

/**
 * 4 bản đồ 2.5D vẽ tay vector cel-shaded, cùng dùng hệ tọa độ 1280×720
 * và đường chân mặt đất cố định y = 382 (bottom: 47%) để nhân vật luôn đứng vững trên sân.
 */
export function AnimatedMapBg({ level, className = "h-full w-full" }: AnimatedMapBgProps) {
  switch (level) {
    case "A1":
      return <ForestRuinsMap className={className} />;
    case "A2":
      return <HarborPierMap className={className} />;
    case "B1":
      return <GrandLibraryMap className={className} />;
    case "B2":
      return <StarlightCitadelMap className={className} />;
  }
}
