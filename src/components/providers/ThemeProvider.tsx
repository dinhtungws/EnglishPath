"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemeMode = "light" | "dark";
export type UiStyle = "neo" | "sketch";
export type AccentPref = "en-US" | "en-GB";

interface ThemeContextValue {
  theme: ThemeMode;
  uiStyle: UiStyle;
  accent: AccentPref;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setUiStyle: (next: UiStyle) => void;
  setAccent: (next: AccentPref) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "englishpath.prefs.v1";

interface StoredPrefs {
  theme: ThemeMode;
  uiStyle: UiStyle;
  accent: AccentPref;
}

const DEFAULT_PREFS: StoredPrefs = { theme: "light", uiStyle: "neo", accent: "en-US" };

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<StoredPrefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
        setPrefs({
          theme: parsed.theme === "dark" ? "dark" : "light",
          uiStyle: parsed.uiStyle === "sketch" ? "sketch" : "neo",
          accent: parsed.accent === "en-GB" ? "en-GB" : "en-US",
        });
      }
    } catch {
      // Bỏ qua lỗi đọc localStorage
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    root.setAttribute("data-style", prefs.uiStyle);
    if (loaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch {
        // Không lưu được khi ở chế độ ẩn danh bị chặn storage
      }
    }
  }, [prefs, loaded]);

  const value: ThemeContextValue = {
    theme: prefs.theme,
    uiStyle: prefs.uiStyle,
    accent: prefs.accent,
    setTheme: (theme) => setPrefs((p) => ({ ...p, theme })),
    toggleTheme: () => setPrefs((p) => ({ ...p, theme: p.theme === "dark" ? "light" : "dark" })),
    setUiStyle: (uiStyle) => setPrefs((p) => ({ ...p, uiStyle })),
    setAccent: (accent) => setPrefs((p) => ({ ...p, accent })),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePrefs(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useThemePrefs phải dùng bên trong ThemeProvider");
  return ctx;
}
