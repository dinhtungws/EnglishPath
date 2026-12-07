import { addDays } from "./dates";
import type { StreakState } from "../types/progress";

/** Cập nhật chuỗi ngày học khi người dùng có hoạt động trong ngày `today`. */
export function touchStreak(streak: StreakState, today: string): StreakState {
  if (streak.lastDay === today) return streak;

  const continues = streak.lastDay === addDays(today, -1);
  const current = continues ? streak.current + 1 : 1;
  return {
    current,
    best: Math.max(streak.best, current),
    lastDay: today,
  };
}

/** Chuỗi hiện tại hiển thị: nếu đã bỏ lỡ hơn 1 ngày thì coi như về 0. */
export function activeStreak(streak: StreakState, today: string): number {
  if (!streak.lastDay) return 0;
  if (streak.lastDay === today || streak.lastDay === addDays(today, -1)) {
    return streak.current;
  }
  return 0;
}
