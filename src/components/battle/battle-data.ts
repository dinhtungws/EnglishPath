import type { CefrLevel } from "@/types/content";
import type { BattleHero, BattleMapConfig, HeroId } from "./types";

export const BATTLE_HEROES: BattleHero[] = [
  {
    id: "knight",
    name: "Kỵ sĩ",
    title: "Kiếm giáp tiên phong",
    skillName: "Trảm Nguyệt",
    skillDesc: "Nhát chém vầng trăng rộng · +3 sát thương gốc & 25% Bạo kích (×1.5)",
    accentClass: "bg-rose-200",
    attackStyle: "melee",
    trailColor: "#DC2626",
  },
  {
    id: "axe",
    name: "Chiến binh rìu",
    title: "Mãnh tướng phá thạch",
    skillName: "Bổ Sơn Địa Liệt",
    skillDesc: "Bổ rìu rung chuyển mặt đất · +5 sát thương bạo lực mỗi đòn đánh",
    accentClass: "bg-amber-200",
    attackStyle: "melee",
    trailColor: "#D97706",
  },
  {
    id: "assassin",
    name: "Sát thủ",
    title: "Bóng ma rừng xanh",
    skillName: "Song Trảm Tốc Biến",
    skillDesc: "Lao bóng chém chữ X · Thưởng sát thương tốc độ gấp đôi khi đáp nhanh",
    accentClass: "bg-emerald-200",
    attackStyle: "melee",
    trailColor: "#16A34A",
  },
  {
    id: "mage",
    name: "Pháp sư",
    title: "Triệu hồi tinh thể",
    skillName: "Tinh Tú Giáng Lâm",
    skillDesc: "Vòng ma pháp triệu hồi tia sáng · +3 dmg mỗi tầng Combo & hồi +4 HP",
    accentClass: "bg-violet-200",
    attackStyle: "ranged",
    trailColor: "#7C3AED",
  },
];

export const HERO_BY_ID: Record<HeroId, BattleHero> = Object.fromEntries(
  BATTLE_HEROES.map((h) => [h.id, h]),
) as Record<HeroId, BattleHero>;

export const BATTLE_MAPS: Record<CefrLevel, BattleMapConfig> = {
  A1: {
    level: "A1",
    name: "Phế Tích Rừng Cổ",
    subtitle: "Đấu trường Sơ cấp · Thảo nguyên & tàn tích đá",
    opponentHeroId: "knight",
    opponentName: "Máy · Kỵ sĩ",
    bossHp: 100,
    bossDamage: 14,
  },
  A2: {
    level: "A2",
    name: "Cầu Cảng Hoàng Hôn",
    subtitle: "Đấu trường Cơ bản · Biển xanh & ngọn hải đăng",
    opponentHeroId: "assassin",
    opponentName: "Máy · Sát thủ",
    bossHp: 110,
    bossDamage: 15,
  },
  B1: {
    level: "B1",
    name: "Sân Thư Viện Cổ",
    subtitle: "Đấu trường Trung cấp · Vòm đá & đèn lồng bay",
    opponentHeroId: "axe",
    opponentName: "Máy · Chiến binh rìu",
    bossHp: 120,
    bossDamage: 16,
  },
  B2: {
    level: "B2",
    name: "Đỉnh Tháp Tinh Tú",
    subtitle: "Đấu trường IELTS 6.5 · Tháp cổ trên mây",
    opponentHeroId: "mage",
    opponentName: "Máy · Pháp sư",
    bossHp: 130,
    bossDamage: 18,
  },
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
  isCrit: boolean;
  label: string;
}

export function computeHeroStrike(
  hero: BattleHero,
  timeLeft: number,
  nextCombo: number,
  random: () => number = Math.random,
): StrikeResult {
  const base = 12;
  const speedBonus = Math.round(timeLeft * 1.4);

  switch (hero.id) {
    case "knight": {
      const isCrit = random() < 0.25;
      const raw = base + 3 + speedBonus;
      const damage = isCrit ? Math.round(raw * 1.5) : raw;
      return {
        damage,
        heal: 0,
        isCrit,
        label: isCrit
          ? `💥 BẠO KÍCH! ${hero.skillName} chém gây ${damage} sát thương!`
          : `⚔️ ${hero.skillName} gây ${damage} sát thương!`,
      };
    }
    case "axe": {
      const damage = base + 5 + speedBonus;
      const isCrit = nextCombo >= 3;
      const finalDamage = isCrit ? damage + 5 : damage;
      return {
        damage: finalDamage,
        heal: 0,
        isCrit,
        label: `🪓 ${hero.skillName} bổ xuống gây ${finalDamage} sát thương!`,
      };
    }
    case "assassin": {
      const fast = timeLeft >= 4.5;
      const damage = base + (fast ? Math.round(timeLeft * 2.5) : speedBonus);
      return {
        damage,
        heal: 0,
        isCrit: fast,
        label: fast
          ? `⚡ CHỚP NHOÁNG! ${hero.skillName} gây ${damage} sát thương!`
          : `🗡️ ${hero.skillName} gây ${damage} sát thương!`,
      };
    }
    case "mage": {
      const comboBonus = Math.min(nextCombo, 5) * 3;
      const damage = base + speedBonus + comboBonus;
      const heal = 4;
      return {
        damage,
        heal,
        isCrit: nextCombo >= 3,
        label: `🔮 ${hero.skillName} (Combo ×${nextCombo}) gây ${damage} sát thương & hồi +${heal} HP!`,
      };
    }
  }
}
