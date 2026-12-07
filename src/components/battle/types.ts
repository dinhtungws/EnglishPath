import type { CefrLevel } from "@/types/content";

export type HeroId = "knight" | "axe" | "assassin" | "mage";

export type FighterState = "idle" | "dash" | "attack" | "hurt" | "ko" | "victory";

export interface BattleHero {
  id: HeroId;
  name: string;
  title: string;
  skillName: string;
  skillDesc: string;
  accentClass: string;
  /** Khoảng cách lao tới khi tấn công (pháp sư đứng tầm xa hơn cận chiến). */
  attackStyle: "melee" | "ranged";
  /** Màu vệt dư ảnh khi lao lên. */
  trailColor: string;
}

export interface BattleMapConfig {
  level: CefrLevel;
  name: string;
  subtitle: string;
  opponentHeroId: HeroId;
  opponentName: string;
  bossHp: number;
  bossDamage: number;
}

export interface ActiveTurnFx {
  seq: number;
  attacker: "player" | "bot";
  heroId: HeroId;
  damage: number;
  heal: number;
  isCrit: boolean;
}
