"use client";

import { useEffect, useRef } from "react";
import type { CefrLevel } from "@/types/content";
import type { ActiveTurnFx, FighterState, HeroId } from "../types";

interface BattleCanvasFxProps {
  level: CefrLevel;
  activeVfx: ActiveTurnFx | null;
  playerDashingIn: boolean;
  opponentDashingIn: boolean;
  playerState: FighterState;
  opponentState: FighterState;
}

type ParticleKind = "ambient" | "spark" | "diamond" | "dust" | "debris" | "fire" | "confetti";

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  outline?: string;
  gravity: number;
  drag: number;
  swayPhase?: number;
  swaySpeed?: number;
}

const HERO_SPARK_COLORS: Record<HeroId, string[]> = {
  knight: ["#FFFFFF", "#CCFBF1", "#FDE047", "#E2E8F0"],
  axe: ["#FEF08A", "#FB923C", "#FFFFFF", "#F97316"],
  assassin: ["#FFFFFF", "#6EE7B7", "#C4B5FD", "#34D399"],
  mage: ["#FFFFFF", "#A5F3FC", "#FEF08A", "#FB923C", "#EF4444"],
};

const CONFETTI_COLORS = ["#FACC15", "#FB7185", "#34D399", "#60A5FA", "#F97316", "#FAF6EE"];

const AMBIENT_COLORS: Record<CefrLevel, string[]> = {
  A1: ["#FCA5A5", "#FFFFFF", "#FEF08A", "#F87171", "#FDE68A"],
  A2: ["#FEF9C3", "#FFFFFF", "#BAE6FD"],
  B1: ["#FEF08A", "#FDE68A", "#FDBA74"],
  B2: ["#FEF9C3", "#E9D5FF", "#93C5FD", "#FDE047"],
};

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Động cơ hạt & VFX Canvas 2D 60fps:
 * - Hạt môi trường liên tục theo từng bản đồ (cánh hoa rừng, bọt nắng biển, đom đóm thư viện, sao băng đỉnh tháp).
 * - Hạt chiến đấu theo thời gian thực: bụi chạy khi lao tới, tia sao hình thoi va chạm, lửa nổ Pháp sư, đá văng Chiến binh rìu,
 *   bụi ngã K.O., và mưa confetti giấy có viền mực khi chiến thắng (giống hệt step_400_media_0 trong video!).
 */
export function BattleCanvasFx({
  level,
  activeVfx,
  playerDashingIn,
  opponentDashingIn,
  playerState,
  opponentState,
}: BattleCanvasFxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sizeRef = useRef({ w: 960, h: 540 });
  const levelRef = useRef<CefrLevel>(level);
  const confettiActiveRef = useRef(false);

  const prevVfxSeqRef = useRef<number>(-1);
  const prevPlayerDashRef = useRef(false);
  const prevOppDashRef = useRef(false);
  const prevPlayerKoRef = useRef(false);
  const prevOppKoRef = useRef(false);

  levelRef.current = level;
  confettiActiveRef.current = playerState === "victory" || opponentState === "victory";

  // Helper spawn bụi chạy trên bãi cát (y ~ 54.5% từ trên xuống)
  const spawnDashDust = (normX: number, dir: 1 | -1) => {
    const { w, h } = sizeRef.current;
    const cx = w * normX;
    const cy = h * 0.542;
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        kind: "dust",
        x: cx + rand(-14, 14),
        y: cy + rand(-6, 5),
        vx: -dir * rand(45, 135),
        vy: rand(-42, -8),
        size: rand(6, 15),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2, 2),
        life: 0,
        maxLife: rand(0.32, 0.56),
        color: i % 2 === 0 ? "#FAF6EE" : "#E7DEC8",
        gravity: -12,
        drag: 0.92,
      });
    }
  };

  // Helper spawn cụm va chạm khi tung skill
  const spawnImpactBurst = (fx: ActiveTurnFx) => {
    const { w, h } = sizeRef.current;
    const impactX = w * (fx.attacker === "player" ? 0.59 : 0.41);
    const impactY = h * 0.46;
    const colors = HERO_SPARK_COLORS[fx.heroId];
    const countMult = fx.isCrit ? 1.45 : 1;

    // 1. Tia sao hình thoi 4 cánh (signature hit-sparks trong video!)
    const diamondCount = Math.round(12 * countMult);
    for (let i = 0; i < diamondCount; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(110, fx.isCrit ? 340 : 250);
      particlesRef.current.push({
        kind: "diamond",
        x: impactX + rand(-22, 22),
        y: impactY + rand(-24, 18),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: rand(5, fx.isCrit ? 13 : 10),
        rot: rand(0, Math.PI),
        vRot: rand(-4, 4),
        life: 0,
        maxLife: rand(0.28, 0.54),
        color: pick(colors),
        gravity: 220,
        drag: 0.93,
      });
    }

    // 2. Hạt tia lửa mảnh bắn tỏa
    const sparkCount = Math.round(14 * countMult);
    for (let i = 0; i < sparkCount; i++) {
      const ang = rand(-Math.PI, Math.PI);
      const spd = rand(140, 380);
      particlesRef.current.push({
        kind: "spark",
        x: impactX + rand(-14, 14),
        y: impactY + rand(-16, 16),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: rand(2.5, 5.2),
        rot: ang,
        vRot: 0,
        life: 0,
        maxLife: rand(0.22, 0.48),
        color: pick(colors),
        gravity: 340,
        drag: 0.94,
      });
    }

    // 3. Khói bụi mặt đất cuộn tròn tại điểm đánh
    for (let i = 0; i < 7; i++) {
      particlesRef.current.push({
        kind: "dust",
        x: impactX + rand(-34, 34),
        y: h * 0.54 + rand(-8, 6),
        vx: rand(-90, 90),
        vy: rand(-65, -18),
        size: rand(9, 20),
        rot: 0,
        vRot: 0,
        life: 0,
        maxLife: rand(0.36, 0.65),
        color: "#FAF6EE",
        gravity: -18,
        drag: 0.91,
      });
    }

    // 4. Hiệu ứng đặc trưng riêng theo từng nhân vật
    if (fx.heroId === "mage") {
      // Mây lửa cam-vàng-đỏ bốc lên (giống step_115_shot_4!)
      const firePalette = ["#FEF08A", "#FACC15", "#FB923C", "#EF4444", "#A5F3FC"];
      for (let i = 0; i < 18; i++) {
        const ang = rand(0, Math.PI * 2);
        const spd = rand(40, 175);
        particlesRef.current.push({
          kind: "fire",
          x: impactX + rand(-26, 26),
          y: impactY + rand(-24, 14),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 55,
          size: rand(10, 24),
          rot: 0,
          vRot: 0,
          life: 0,
          maxLife: rand(0.34, 0.66),
          color: pick(firePalette),
          gravity: -40,
          drag: 0.91,
        });
      }
    } else if (fx.heroId === "axe") {
      // Mảnh đá xám văng có viền mực (giống step_94_shot_4)
      for (let i = 0; i < 10; i++) {
        particlesRef.current.push({
          kind: "debris",
          x: impactX + rand(-26, 26),
          y: h * 0.54,
          vx: rand(-180, 180),
          vy: rand(-240, -110),
          size: rand(5, 10),
          rot: rand(0, Math.PI * 2),
          vRot: rand(-9, 9),
          life: 0,
          maxLife: rand(0.45, 0.78),
          color: i % 2 === 0 ? "#85807A" : "#6B6762",
          outline: "#231F20",
          gravity: 560,
          drag: 0.98,
        });
      }
    }
  };

  // Helper spawn bụi & sỏi khi bị K.O. ngã xuống cát
  const spawnKoBurst = (normX: number) => {
    const { w, h } = sizeRef.current;
    const cx = w * normX;
    const cy = h * 0.545;
    for (let i = 0; i < 14; i++) {
      particlesRef.current.push({
        kind: i < 8 ? "dust" : "debris",
        x: cx + rand(-34, 34),
        y: cy + rand(-6, 6),
        vx: rand(-140, 140),
        vy: rand(-150, -35),
        size: i < 8 ? rand(10, 20) : rand(4, 8),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-8, 8),
        life: 0,
        maxLife: rand(0.42, 0.78),
        color: i < 8 ? "#F2EAD4" : "#78716C",
        outline: i < 8 ? undefined : "#231F20",
        gravity: i < 8 ? -10 : 480,
        drag: i < 8 ? 0.91 : 0.98,
      });
    }
  };

  // Helper spawn confetti khi chiến thắng (giống hệt step_400_media_0!)
  const spawnConfettiBatch = (count: number, fromTop: boolean) => {
    const { w, h } = sizeRef.current;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        kind: "confetti",
        x: rand(w * 0.14, w * 0.86),
        y: fromTop ? rand(-24, h * 0.12) : rand(h * 0.25, h * 0.55),
        vx: rand(-55, 55),
        vy: fromTop ? rand(55, 130) : rand(-140, -30),
        size: rand(5.5, 9.5),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-6, 6),
        life: 0,
        maxLife: rand(1.9, 3.2),
        color: pick(CONFETTI_COLORS),
        outline: "#231F20",
        gravity: 95,
        drag: 0.985,
        swayPhase: rand(0, Math.PI * 2),
        swaySpeed: rand(2.5, 5),
      });
    }
  };

  // Lắng nghe sự kiện chiến đấu để bắn burst particles đúng thời điểm
  useEffect(() => {
    if (activeVfx && activeVfx.seq !== prevVfxSeqRef.current) {
      prevVfxSeqRef.current = activeVfx.seq;
      spawnImpactBurst(activeVfx);
    }
  }, [activeVfx]);

  useEffect(() => {
    if (playerDashingIn && !prevPlayerDashRef.current) {
      spawnDashDust(0.4, 1);
    }
    prevPlayerDashRef.current = playerDashingIn;
  }, [playerDashingIn]);

  useEffect(() => {
    if (opponentDashingIn && !prevOppDashRef.current) {
      spawnDashDust(0.6, -1);
    }
    prevOppDashRef.current = opponentDashingIn;
  }, [opponentDashingIn]);

  useEffect(() => {
    if (playerState === "ko" && !prevPlayerKoRef.current) {
      spawnKoBurst(0.39);
    }
    prevPlayerKoRef.current = playerState === "ko";
  }, [playerState]);

  useEffect(() => {
    if (opponentState === "ko" && !prevOppKoRef.current) {
      spawnKoBurst(0.61);
    }
    prevOppKoRef.current = opponentState === "ko";
  }, [opponentState]);

  useEffect(() => {
    if (playerState === "victory" || opponentState === "victory") {
      spawnConfettiBatch(28, false);
    }
  }, [playerState, opponentState]);

  // Vòng lặp Canvas 60fps (tự dừng sạch khi unmount hoặc prefers-reduced-motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { w: rect.width, h: rect.height };
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    // Khởi tạo sẵn 14 hạt môi trường nhẹ để khung hình sống động ngay lập tức
    const seedAmbient = (anywhere: boolean) => {
      const { w, h } = sizeRef.current;
      const lvl = levelRef.current;
      const colors = AMBIENT_COLORS[lvl];
      const rises = lvl === "B1" || lvl === "B2";
      particlesRef.current.push({
        kind: "ambient",
        x: anywhere ? rand(0, w) : rand(-20, w * 0.95),
        y: anywhere ? rand(0, h * 0.78) : rises ? rand(h * 0.42, h * 0.72) : rand(-10, h * 0.25),
        vx: rises ? rand(-12, 16) : rand(14, 34),
        vy: rises ? rand(-24, -9) : rand(12, 28),
        size: lvl === "A1" ? rand(4.5, 8.2) : rand(2.2, 4.4),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.2, 2.2),
        life: anywhere ? rand(0, 3) : 0,
        maxLife: rand(5.2, 8.5),
        color: pick(colors),
        gravity: 0,
        drag: 1,
        swayPhase: rand(0, Math.PI * 2),
        swaySpeed: rand(1.4, 2.8),
      });
    };

    for (let i = 0; i < 14; i++) seedAmbient(true);

    let rafId = 0;
    let last = performance.now();
    let ambientAcc = 0;
    let confettiAcc = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      // Bổ sung hạt môi trường định kỳ
      ambientAcc += dt;
      if (ambientAcc > 0.42) {
        ambientAcc = 0;
        const ambientCount = particlesRef.current.filter((p) => p.kind === "ambient").length;
        if (ambientCount < 18) seedAmbient(false);
      }

      // Mưa confetti rơi nhẹ liên tục trong màn hình thắng trận
      if (confettiActiveRef.current) {
        confettiAcc += dt;
        if (confettiAcc > 0.28) {
          confettiAcc = 0;
          spawnConfettiBatch(4, true);
        }
      }

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }

        const t = p.life / p.maxLife;
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;

        const sway =
          p.swayPhase !== undefined && p.swaySpeed !== undefined
            ? Math.sin(p.swayPhase + p.life * p.swaySpeed) * 18 * dt
            : 0;

        p.x += p.vx * dt + sway;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        let alpha = 1;
        if (p.kind === "ambient") {
          alpha = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 0.88;
        } else if (p.kind === "confetti") {
          alpha = t > 0.82 ? (1 - t) / 0.18 : 0.95;
        } else {
          alpha = Math.max(0, 1 - t * t);
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.kind === "ambient") {
          ctx.fillStyle = p.color;
          if (levelRef.current === "A1") {
            // Cánh hoa / lá rơi kiểu anime
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.65);
            ctx.quadraticCurveTo(p.size * 0.6, 0, 0, p.size * 0.65);
            ctx.quadraticCurveTo(-p.size * 0.6, 0, 0, -p.size * 0.65);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (p.kind === "diamond") {
          // Ngôi sao 4 cánh trắng/vàng sắc nét khi va chạm
          const r = p.size * (1 - t * 0.35);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
          ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
          ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
          ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
          ctx.fill();
        } else if (p.kind === "spark") {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 1.4, -p.size * 0.35, p.size * 2.8, p.size * 0.7);
        } else if (p.kind === "dust" || p.kind === "fire") {
          const r = p.size * (0.75 + t * 0.65);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "debris") {
          const s = p.size;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-s * 0.6, s * 0.4);
          ctx.lineTo(0, -s * 0.6);
          ctx.lineTo(s * 0.65, s * 0.25);
          ctx.closePath();
          ctx.fill();
          if (p.outline) {
            ctx.strokeStyle = p.outline;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        } else if (p.kind === "confetti") {
          const flip = Math.cos(p.life * 7 + (p.swayPhase ?? 0));
          ctx.scale(1, Math.max(0.25, Math.abs(flip)));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.55, -p.size * 0.35, p.size * 1.1, p.size * 0.7);
          if (p.outline) {
            ctx.strokeStyle = p.outline;
            ctx.lineWidth = 1.1;
            ctx.strokeRect(-p.size * 0.55, -p.size * 0.35, p.size * 1.1, p.size * 0.7);
          }
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    />
  );
}
