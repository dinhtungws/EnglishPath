/** Quy tắc chống gian lận chuyển tab / rời cửa sổ khi đang đấu trí. */

/** Cho phép tối đa 3 lần cảnh báo (mỗi lần chấm sai câu hiện tại); vượt quá 3 lần (lần thứ 4) xử thua. */
export const MAX_TAB_WARNINGS = 3;

export type TabPenaltyAction = "wrong_only" | "forfeit";

/**
 * Nhận tổng số lần chuyển tab MỚI (đã +1) và trả về hình phạt tương ứng:
 * - 1, 2, 3: chấm sai câu đang trả lời + cảnh báo
 * - >= 4 (quá 3 lần): tự động xử thua trận đấu
 */
export function evaluateTabPenalty(newViolationCount: number): TabPenaltyAction {
  return newViolationCount > MAX_TAB_WARNINGS ? "forfeit" : "wrong_only";
}
