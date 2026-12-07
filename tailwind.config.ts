import type { Config } from "tailwindcss";

/**
 * Phong cách "giấy kẻ ô + viền đậm + bóng khối" (neo-brutalism).
 * Màu sắc dùng biến CSS (src/styles/theme.css) để đổi sáng/tối dễ dàng.
 */
const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        card: "rgb(var(--c-card) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        brand: "rgb(var(--c-brand) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        good: "rgb(var(--c-good) / <alpha-value>)",
        bad: "rgb(var(--c-bad) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      boxShadow: {
        neo: "4px 4px 0 0 rgb(var(--c-ink))",
        "neo-sm": "2px 2px 0 0 rgb(var(--c-ink))",
        "neo-lg": "6px 6px 0 0 rgb(var(--c-ink))",
      },
      borderWidth: { 3: "3px" },
    },
  },
  plugins: [],
};

export default config;
