"use client";

import { useSession } from "next-auth/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { todayKey } from "@/lib/dates";
import { hasProgress, mergeProgress } from "@/lib/progress-merge";
import { addActivity, completeLesson, recordAnswer, recordGrammarScore } from "@/lib/progress-ops";
import { sanitizeProgress } from "@/lib/progress-validate";
import { isDue, isMastered } from "@/lib/srs";
import { activeStreak } from "@/lib/streak";
import { createEmptyProgress, type Progress } from "@/types/progress";

const LOCAL_KEY = "englishpath.progress.v1";

interface ProgressContextValue {
  progress: Progress;
  ready: boolean;
  syncing: boolean;
  streak: number;
  dueCount: number;
  masteredCount: number;
  recordWord: (wordId: string, correct: boolean) => void;
  markLessonComplete: (lessonId: string) => void;
  saveGrammar: (slug: string, score: number, total: number) => void;
  awardXp: (xp: number, actions?: number) => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function readLocal(): Progress {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return createEmptyProgress();
    const clean = sanitizeProgress(JSON.parse(raw));
    return clean ?? createEmptyProgress();
  } catch {
    return createEmptyProgress();
  }
}

function writeLocal(progress: Progress): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(progress));
  } catch {
    // Bỏ qua khi storage đầy
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const isSignedIn = status === "authenticated";

  const [progress, setProgress] = useState<Progress>(createEmptyProgress);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncedServer = useRef(false);

  // 1. Đọc tiến độ cục bộ ngay khi mount
  useEffect(() => {
    setProgress(readLocal());
    setReady(true);
  }, []);

  // 2. Khi đã đăng nhập, đồng bộ hai chiều với server (gộp dữ liệu khách nếu có)
  useEffect(() => {
    if (!ready || !isSignedIn || syncedServer.current) return;
    syncedServer.current = true;
    let cancelled = false;

    async function syncInitial() {
      setSyncing(true);
      try {
        const res = await fetch("/api/progress", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { progress: Progress };
        const serverProgress = sanitizeProgress(data.progress) ?? createEmptyProgress();
        const localProgress = readLocal();
        const combined = hasProgress(localProgress)
          ? mergeProgress(serverProgress, localProgress)
          : serverProgress;

        if (!cancelled) {
          setProgress(combined);
          writeLocal(combined);
        }

        if (hasProgress(localProgress)) {
          await fetch("/api/progress", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ progress: combined, merge: true }),
          });
        }
      } catch {
        // Giữ dữ liệu cục bộ nếu tạm mất mạng
      } finally {
        if (!cancelled) setSyncing(false);
      }
    }

    void syncInitial();
    return () => {
      cancelled = true;
    };
  }, [ready, isSignedIn]);

  // Reset cờ đồng bộ nếu đăng xuất
  useEffect(() => {
    if (status === "unauthenticated") syncedServer.current = false;
  }, [status]);

  // 3. Lưu tự động (localStorage ngay lập tức + debounce lên server khi đăng nhập)
  const persist = useCallback(
    (next: Progress) => {
      writeLocal(next);
      if (!isSignedIn) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        setSyncing(true);
        try {
          await fetch("/api/progress", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ progress: next }),
          });
        } catch {
          // Sẽ thử lại ở lần thay đổi kế tiếp
        } finally {
          setSyncing(false);
        }
      }, 600);
    },
    [isSignedIn],
  );

  const mutate = useCallback(
    (fn: (current: Progress, today: string) => Progress) => {
      setProgress((current) => {
        const next = fn(current, todayKey());
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const recordWord = useCallback(
    (wordId: string, correct: boolean) => mutate((cur, today) => recordAnswer(cur, wordId, correct, today)),
    [mutate],
  );

  const markLessonComplete = useCallback(
    (lessonId: string) => mutate((cur, today) => completeLesson(cur, lessonId, today)),
    [mutate],
  );

  const saveGrammar = useCallback(
    (slug: string, score: number, total: number) =>
      mutate((cur, today) => recordGrammarScore(cur, slug, score, total, today)),
    [mutate],
  );

  const awardXp = useCallback(
    (xp: number, actions = 1) => mutate((cur, today) => addActivity(cur, today, xp, actions)),
    [mutate],
  );

  const resetProgress = useCallback(() => {
    const empty = createEmptyProgress();
    setProgress(empty);
    persist(empty);
  }, [persist]);

  const today = todayKey();
  const value = useMemo<ProgressContextValue>(() => {
    const cards = Object.values(progress.words);
    return {
      progress,
      ready,
      syncing,
      streak: activeStreak(progress.streak, today),
      dueCount: cards.filter((c) => isDue(c, today)).length,
      masteredCount: cards.filter(isMastered).length,
      recordWord,
      markLessonComplete,
      saveGrammar,
      awardXp,
      resetProgress,
    };
  }, [progress, ready, syncing, today, recordWord, markLessonComplete, saveGrammar, awardXp, resetProgress]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress phải dùng bên trong ProgressProvider");
  return ctx;
}
