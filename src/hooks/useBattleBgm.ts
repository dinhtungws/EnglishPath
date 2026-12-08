"use client";

import { useCallback, useEffect, useState } from "react";
import {
  setBattleBgmVolume,
  startBattleBgm,
  stopBattleBgm,
  unlockBattleAudio,
} from "@/components/battle/battle-bgm";
import type { CefrLevel } from "@/types/content";

const STORAGE_KEY = "ep_battle_bgm_on";

function readInitialEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? true : saved === "1";
  } catch {
    return true;
  }
}

interface UseBattleBgmOptions {
  level: CefrLevel;
  /** Bật phát nhạc khi `active === true` và người dùng không tắt nhạc nền */
  active: boolean;
  /** Khi component con (vd: PvpArena) đang nắm quyền phát nhạc */
  yieldControl?: boolean;
  volume?: number;
}

/** Đồng bộ trạng thái bật/tắt & phát nhạc nền riêng cho từng map đấu trường. */
export function useBattleBgm({ level, active, yieldControl = false, volume = 0.42 }: UseBattleBgmOptions) {
  const [bgmOn, setBgmOn] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setBgmOn(readInitialEnabled());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!yieldControl) setBattleBgmVolume(volume);
  }, [volume, yieldControl]);

  useEffect(() => {
    if (!yieldControl) setBgmOn(readInitialEnabled());
  }, [yieldControl]);

  useEffect(() => {
    if (!hydrated || yieldControl) return;
    if (active && bgmOn) {
      startBattleBgm(level);
    } else {
      stopBattleBgm(320);
    }
  }, [hydrated, yieldControl, active, bgmOn, level]);

  // Tắt nhạc sạch sẽ khi rời khỏi trang đấu trường
  useEffect(() => {
    return () => {
      stopBattleBgm(260);
    };
  }, []);

  const toggleBgm = useCallback(() => {
    unlockBattleAudio();
    setBgmOn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Bỏ qua nếu trình duyệt chặn storage
      }
      return next;
    });
  }, []);

  return { bgmOn, toggleBgm, unlockAudio: unlockBattleAudio };
}
