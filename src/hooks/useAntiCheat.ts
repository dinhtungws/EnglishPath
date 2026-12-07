"use client";

import { useEffect, useRef } from "react";

interface UseAntiCheatOptions {
  /** Chỉ bật theo dõi khi trận đấu đang diễn ra. */
  enabled: boolean;
  /** Hàm gọi mỗi khi phát hiện người chơi chuyển tab / rời cửa sổ trình duyệt. */
  onViolation: () => void;
  /** Khoảng thời gian chống đếm trùng (ms) khi blur & visibilitychange cùng bắn. */
  debounceMs?: number;
}

/**
 * Phát hiện người dùng chuyển tab (`visibilitychange`) hoặc rời sang cửa sổ khác (`window.blur`).
 * Có debounce 450ms để 1 lần Alt+Tab chỉ bị tính đúng 1 lần vi phạm.
 */
export function useAntiCheat({ enabled, onViolation, debounceMs = 450 }: UseAntiCheatOptions): void {
  const callbackRef = useRef(onViolation);
  const lastFiredRef = useRef(0);

  useEffect(() => {
    callbackRef.current = onViolation;
  }, [onViolation]);

  useEffect(() => {
    if (!enabled) return;

    function trigger() {
      const now = Date.now();
      if (now - lastFiredRef.current < debounceMs) return;
      lastFiredRef.current = now;
      callbackRef.current();
    }

    function onVisibilityChange() {
      if (document.hidden) trigger();
    }

    function onWindowBlur() {
      trigger();
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [enabled, debounceMs]);
}
