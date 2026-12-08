import type { CefrLevel } from "@/types/content";
import type { BattleHero, BattleMapConfig, HeroId } from "./types";

/** Hằng số cân bằng đấu trường: 10 câu/trận, 100 HP, 20 sát thương cố định (không bạo kích). */
export const ARENA_TOTAL_ROUNDS = 10;
export const ARENA_MAX_HP = 100;
export const ARENA_FLAT_DAMAGE = 20;

export const BATTLE_HEROES: BattleHero[] = [
  {
    id: "knight",
    name: "Hiệp sĩ Hoàng Gia",
    title: "Kỵ sĩ Bàn Tròn · Anh Quốc",
    skillName: "Thánh Kiếm Excalibur",
    skillDesc: `Vung thánh kiếm ánh vàng hoàng gia · Gây cố định ${ARENA_FLAT_DAMAGE} sát thương khi đáp đúng trước`,
    accentClass: "bg-rose-200",
    attackStyle: "melee",
    trailColor: "#DC2626",
  },
  {
    id: "axe",
    name: "Chiến binh Bắc Âu",
    title: "Mãnh tướng Cao Nguyên",
    skillName: "Búa Sấm Cao Nguyên",
    skillDesc: `Bổ chiến rìu Celtic chấn động đá cổ · Gây cố định ${ARENA_FLAT_DAMAGE} sát thương khi đáp đúng trước`,
    accentClass: "bg-amber-200",
    attackStyle: "melee",
    trailColor: "#D97706",
  },
  {
    id: "assassin",
    name: "Kiếm sĩ Ngự Lâm",
    title: "Kiếm liễu Hoàng Cung",
    skillName: "Liên Kích Ngự Lâm",
    skillDesc: `Đâm song kiếm liễu chữ X tốc độ cao · Gây cố định ${ARENA_FLAT_DAMAGE} sát thương khi đáp đúng trước`,
    accentClass: "bg-sky-200",
    attackStyle: "melee",
    trailColor: "#0284C7",
  },
  {
    id: "mage",
    name: "Pháp sư Oxford",
    title: "Học giả Tinh Tú Châu Âu",
    skillName: "Tinh Cầu Học Viện",
    skillDesc: `Triệu hồi vòng thiên văn & cầu sao vàng-lam · Gây cố định ${ARENA_FLAT_DAMAGE} sát thương khi đáp đúng trước`,
    accentClass: "bg-violet-200",
    attackStyle: "ranged",
    trailColor: "#4F46E5",
  },
];

export const HERO_BY_ID: Record<HeroId, BattleHero> = Object.fromEntries(
  BATTLE_HEROES.map((h) => [h.id, h]),
) as Record<HeroId, BattleHero>;

export const BATTLE_MAPS: Record<CefrLevel, BattleMapConfig> = {
  A1: {
    level: "A1",
    name: "Làng Cổ Cotswolds",
    subtitle: "Đấu trường Sơ cấp · Đồng cỏ Anh Quốc & tu viện đá cổ",
    opponentHeroId: "knight",
    opponentName: "Máy · Hiệp sĩ Hoàng Gia",
    bossHp: ARENA_MAX_HP,
    bossDamage: ARENA_FLAT_DAMAGE,
  },
  A2: {
    level: "A2",
    name: "Quảng Trường Big Ben",
    subtitle: "Đấu trường Cơ bản · Tháp đồng hồ London & bờ sông Thames",
    opponentHeroId: "assassin",
    opponentName: "Máy · Kiếm sĩ Ngự Lâm",
    bossHp: ARENA_MAX_HP,
    bossDamage: ARENA_FLAT_DAMAGE,
  },
  B1: {
    level: "B1",
    name: "Thư Viện Hoàng Gia Oxford",
    subtitle: "Đấu trường Trung cấp · Mái vòm cổ điển & hành lang Gothic",
    opponentHeroId: "axe",
    opponentName: "Máy · Chiến binh Bắc Âu",
    bossHp: ARENA_MAX_HP,
    bossDamage: ARENA_FLAT_DAMAGE,
  },
  B2: {
    level: "B2",
    name: "Thành Cổ Hoàng Gia Châu Âu",
    subtitle: "Đấu trường B2 · Lâu đài trên đỉnh Alps & Đồng hồ Thiên văn",
    opponentHeroId: "mage",
    opponentName: "Máy · Pháp sư Oxford",
    bossHp: ARENA_MAX_HP,
    bossDamage: ARENA_FLAT_DAMAGE,
  },
};

/** Tốc độ phản xạ & độ chính xác của Máy theo cấp độ CEFR (đua trả lời đúng trước với người chơi). */
export const BOT_PROFILE_BY_LEVEL: Record<
  CefrLevel,
  { minMs: number; maxMs: number; accuracy: number }
> = {
  A1: { minMs: 3600, maxMs: 5800, accuracy: 0.78 },
  A2: { minMs: 3100, maxMs: 5200, accuracy: 0.82 },
  B1: { minMs: 2600, maxMs: 4600, accuracy: 0.86 },
  B2: { minMs: 2200, maxMs: 4000, accuracy: 0.9 },
};

/** Chọn đối thủ khác với nhân vật người chơi chọn để 2 bên luôn dễ phân biệt. */
export function pickOpponentHero(level: CefrLevel, playerHeroId: HeroId): BattleHero {
  const defaultId = BATTLE_MAPS[level].opponentHeroId;
  if (defaultId !== playerHeroId) return HERO_BY_ID[defaultId];
  const fallback = BATTLE_HEROES.find((h) => h.id !== playerHeroId) ?? BATTLE_HEROES[0];
  return fallback;
}

export interface StrikeResult {
  damage: number;
  heal: number;
  isCrit: false;
  label: string;
}

/**
 * Mọi đòn tấn công trong đấu trường đều gây sát thương cố định bằng nhau (20 HP),
 * tuyệt đối không có bạo kích hay hiệu ứng hồi máu chênh lệch.
 */
export function computeHeroStrike(hero: BattleHero): StrikeResult {
  const icon =
    hero.id === "knight"
      ? "⚔️"
      : hero.id === "axe"
        ? "🪓"
        : hero.id === "assassin"
          ? "🤺"
          : "✨";
  return {
    damage: ARENA_FLAT_DAMAGE,
    heal: 0,
    isCrit: false,
    label: `${icon} ${hero.skillName} đánh trúng gây ${ARENA_FLAT_DAMAGE} sát thương!`,
  };
}
