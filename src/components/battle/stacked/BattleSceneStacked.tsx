"use client";

import { useEffect, useRef } from "react";
import type { CefrLevel } from "@/types/content";
import type { ActiveTurnFx, BattleHero, FighterState, HeroId } from "../types";
import {
  blitStackToArtBuffer,
  loadStack,
  packABGR,
  StackScratch,
  type LoadedStack,
} from "./stack-renderer";

interface BattleSceneStackedProps {
  level: CefrLevel;
  playerHeroId: HeroId;
  opponentHeroId: HeroId;
  playerAttackStyle: BattleHero["attackStyle"];
  opponentAttackStyle: BattleHero["attackStyle"];
  playerState: FighterState;
  opponentState: FighterState;
  playerDashingIn: boolean;
  opponentDashingIn: boolean;
  activeVfx: ActiveTurnFx | null;
  /** Optional interactive 360° orbit offset (e.g. Lobby turntable preview) */
  orbitTurn?: number;
  className?: string;
}

const ART_W = 320;
const ART_H = 180;

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface ActiveSkillFlight {
  seq: number;
  heroId: HeroId;
  attacker: "player" | "bot";
  age: number;
  duration: number;
  impactSpawned: boolean;
}

const SKILL_COLORS: Record<HeroId, [string, string, string]> = {
  knight: ["#FFFDF4", "#FFE066", "#F59E0B"],
  axe: ["#FFF4D6", "#FF8A30", "#DC2626"],
  assassin: ["#FFFFFF", "#5EF2FF", "#A855F7"],
  mage: ["#FFFFFF", "#5EF2FF", "#818CF8"],
};

const MAP_PROPS_BY_LEVEL: Record<CefrLevel, string[]> = {
  A1: ["prop_windmill", "prop_cottage", "prop_oak", "prop_autumn_tree", "prop_lamp"],
  A2: ["prop_big_ben", "prop_phone_booth", "prop_thames_boat", "prop_lamp"],
  B1: ["prop_oxford_dome", "prop_spellbook", "prop_chandelier"],
  B2: ["prop_citadel_tower", "prop_crystal_pylon", "prop_oak"],
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke?: string,
) {
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy), rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** Paint the living pixel-art European backdrop & arena ground into the 320x180 art canvas. */
function drawEuropeanBackdrop(ctx: CanvasRenderingContext2D, level: CefrLevel, t: number) {
  if (level === "A1") {
    // A1: Cotswolds English Countryside
    const sky = ctx.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, "#64B8E8");
    sky.addColorStop(1, "#D8F0FA");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_W, 96);

    // Warm sun + drifting pixel clouds
    ctx.fillStyle = "#FFF4B8";
    ctx.fillRect(268, 12, 16, 16);
    ctx.fillStyle = "#FFE066";
    ctx.fillRect(271, 15, 10, 10);

    for (let i = 0; i < 4; i++) {
      const cx = ((i * 92 + t * (5 + i * 1.4)) % (ART_W + 60)) - 30;
      const cy = 14 + (i % 2) * 14;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(Math.round(cx), cy, 28, 7);
      ctx.fillRect(Math.round(cx) + 5, cy - 4, 16, 5);
      ctx.fillStyle = "#D4E8F2";
      ctx.fillRect(Math.round(cx) + 2, cy + 6, 24, 2);
    }

    // Distant rolling Cotswolds hills
    drawPixelCircle(ctx, 70, 102, 110, 36, "#5EA85E");
    drawPixelCircle(ctx, 250, 104, 120, 40, "#4E9852");
    drawPixelCircle(ctx, 165, 112, 130, 32, "#6EBC62");

    // Lush meadow floor
    ctx.fillStyle = "#76C468";
    ctx.fillRect(0, 92, ART_W, ART_H - 92);
    // Subtle checkerboard meadow grass bands
    ctx.fillStyle = "#69B55C";
    for (let y = 96; y < ART_H; y += 10) {
      ctx.fillRect(0, y, ART_W, 3);
    }

    // Winding English brook behind arena
    ctx.fillStyle = "#5CC8E0";
    ctx.fillRect(0, 100, ART_W, 9);
    ctx.fillStyle = "#A4ECF8";
    for (let x = 0; x < ART_W; x += 24) {
      const sx = Math.round((x + t * 14) % ART_W);
      ctx.fillRect(sx, 103, 9, 2);
    }

    // Cobblestone Cotswolds Battle Arena Circle
    drawPixelCircle(ctx, 160, 136, 98, 25, "#9C9486", "#4A4640");
    drawPixelCircle(ctx, 160, 135, 92, 22, "#D8CEB8");
    drawPixelCircle(ctx, 160, 135, 78, 17, "#C8BD9F");
    // Center emblem
    drawPixelCircle(ctx, 160, 135, 18, 5, "#DFC88E", "#9C8454");

    // Circling English countryside birds
    ctx.fillStyle = "#2C3848";
    for (let b = 0; b < 3; b++) {
      const bx = Math.round(((b * 95 + t * 18) % (ART_W + 20)) - 10);
      const by = Math.round(24 + b * 7 + Math.sin(t * 4 + b) * 3);
      const flap = Math.sin(t * 10 + b * 2) > 0 ? -1 : 1;
      ctx.fillRect(bx, by, 2, 1);
      ctx.fillRect(bx - 2, by + flap, 2, 1);
      ctx.fillRect(bx + 2, by + flap, 2, 1);
    }
    return;
  }

  if (level === "A2") {
    // A2: London Big Ben & River Thames Golden Sunset
    const sky = ctx.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, "#2E4680");
    sky.addColorStop(0.55, "#8E648C");
    sky.addColorStop(1, "#F4A46A");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_W, 96);

    // Setting golden London sun
    drawPixelCircle(ctx, 160, 74, 22, 22, "#FFD278");
    drawPixelCircle(ctx, 160, 74, 15, 15, "#FFF2B8");

    // Rotating London Eye Ferris Wheel silhouette on left-center skyline!
    const eyeX = 118;
    const eyeY = 58;
    const eyeR = 26;
    ctx.strokeStyle = "#E4EAF4";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 10, 92);
    ctx.lineTo(eyeX, eyeY);
    ctx.lineTo(eyeX + 10, 92);
    ctx.stroke();
    // Rotating spokes & glowing passenger capsules
    const wheelAng = t * 0.35;
    for (let i = 0; i < 12; i++) {
      const a = wheelAng + (i * Math.PI * 2) / 12;
      const px = Math.round(eyeX + Math.cos(a) * eyeR);
      const py = Math.round(eyeY + Math.sin(a) * eyeR);
      ctx.strokeStyle = "rgba(228,234,244,0.45)";
      ctx.beginPath();
      ctx.moveTo(eyeX, eyeY);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = "#FFF0A0";
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }

    // Tower Bridge silhouette on far right skyline
    ctx.fillStyle = "#485474";
    ctx.fillRect(216, 48, 12, 44);
    ctx.fillRect(262, 48, 12, 44);
    ctx.fillRect(226, 56, 38, 4);
    ctx.fillRect(204, 78, 86, 5);
    ctx.fillStyle = "#FFE080";
    ctx.fillRect(220, 56, 4, 4);
    ctx.fillRect(266, 56, 4, 4);

    // Shimmering River Thames (y=86..114)
    const river = ctx.createLinearGradient(0, 86, 0, 116);
    river.addColorStop(0, "#386898");
    river.addColorStop(1, "#224670");
    ctx.fillStyle = river;
    ctx.fillRect(0, 86, ART_W, 30);
    // Golden sunset water sparkles
    ctx.fillStyle = "#FFD684";
    for (let i = 0; i < 16; i++) {
      const rx = Math.round((i * 22 + Math.sin(t * 2 + i) * 6 + ART_W) % ART_W);
      const ry = 90 + (i % 4) * 5;
      ctx.fillRect(rx, ry, 7, 1);
    }

    // Westminster Embankment stone parapet + cobblestone plaza
    ctx.fillStyle = "#6C707C";
    ctx.fillRect(0, 112, ART_W, 4);
    ctx.fillStyle = "#9498A4";
    ctx.fillRect(0, 116, ART_W, ART_H - 116);
    // Stone tile grid
    ctx.fillStyle = "#848896";
    for (let y = 122; y < ART_H; y += 10) {
      ctx.fillRect(0, y, ART_W, 1);
    }

    // Westminster Battle Arena
    drawPixelCircle(ctx, 160, 140, 98, 24, "#525866", "#262A34");
    drawPixelCircle(ctx, 160, 139, 92, 21, "#C8C2B4");
    drawPixelCircle(ctx, 160, 139, 76, 16, "#B4AEA0");
    drawPixelCircle(ctx, 160, 139, 20, 5, "#D97706", "#7C2D12");
    return;
  }

  if (level === "B1") {
    // B1: Oxford Grand Library Hall (Warm candlelit academia)
    const wall = ctx.createLinearGradient(0, 0, 0, 108);
    wall.addColorStop(0, "#241D3C");
    wall.addColorStop(1, "#4A3658");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, ART_W, 108);

    // Tall Gothic stained-glass library arches in background
    for (let i = 0; i < 5; i++) {
      const ax = 22 + i * 64;
      ctx.fillStyle = "#1B152C";
      ctx.fillRect(ax, 18, 26, 72);
      ctx.fillStyle = "#5E4A8C";
      ctx.fillRect(ax + 3, 22, 20, 64);
      ctx.fillStyle = "#FFD670";
      ctx.fillRect(ax + 8, 28, 10, 16);
      // Wooden bookshelves between arches
      ctx.fillStyle = "#5C3A24";
      ctx.fillRect(ax + 30, 32, 30, 58);
      for (let shelf = 0; shelf < 4; shelf++) {
        ctx.fillStyle = shelf % 2 === 0 ? "#A8383B" : "#3A6EA5";
        ctx.fillRect(ax + 33, 38 + shelf * 12, 24, 6);
      }
    }

    // Polished Oxford oak floor
    ctx.fillStyle = "#6E472C";
    ctx.fillRect(0, 96, ART_W, ART_H - 96);
    ctx.fillStyle = "#5A3822";
    for (let y = 102; y < ART_H; y += 8) {
      ctx.fillRect(0, y, ART_W, 1);
    }

    // Royal Crimson & Gold Oxford Carpet Arena
    drawPixelCircle(ctx, 160, 138, 100, 25, "#7F1D1D", "#F59E0B");
    drawPixelCircle(ctx, 160, 137, 92, 21, "#991B1B");
    drawPixelCircle(ctx, 160, 137, 78, 16, "#B91C1C", "#FCD34D");
    drawPixelCircle(ctx, 160, 137, 22, 6, "#F59E0B", "#FFFBEB");

    // Floating warm dust motes
    ctx.fillStyle = "#FFE694";
    for (let i = 0; i < 14; i++) {
      const mx = Math.round((i * 27 + Math.sin(t * 0.9 + i) * 14 + ART_W) % ART_W);
      const my = Math.round((110 - ((t * 8 + i * 19) % 95) + 95) % 95 + 10);
      ctx.fillRect(mx, my, 2, 2);
    }
    return;
  }

  // B2: Grand European Alpine Citadel under Starlit Aurora Sky
  const sky = ctx.createLinearGradient(0, 0, 0, 100);
  sky.addColorStop(0, "#12132E");
  sky.addColorStop(0.6, "#282256");
  sky.addColorStop(1, "#5B3472");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ART_W, 100);

  // Twinkling pixel stars
  for (let i = 0; i < 24; i++) {
    const sx = (i * 37 + 13) % ART_W;
    const sy = (i * 19 + 5) % 62;
    const blink = Math.sin(t * 3 + i * 1.7) > -0.2;
    if (blink) {
      ctx.fillStyle = i % 3 === 0 ? "#94F4FF" : "#FFF8DC";
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, 1);
    }
  }

  // Snow-capped European Alpine mountain peaks
  const peaks = [
    [40, 32, 90],
    [130, 24, 110],
    [220, 28, 105],
    [290, 38, 80],
  ];
  for (const [px, py, baseW] of peaks) {
    ctx.fillStyle = "#312E5E";
    ctx.beginPath();
    ctx.moveTo(px - baseW / 2, 98);
    ctx.lineTo(px, py);
    ctx.lineTo(px + baseW / 2, 98);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = "#DCE6FA";
    ctx.beginPath();
    ctx.moveTo(px - baseW * 0.16, py + 20);
    ctx.lineTo(px, py);
    ctx.lineTo(px + baseW * 0.16, py + 20);
    ctx.closePath();
    ctx.fill();
  }

  // Rotating Glowing Astronomical Clock behind center gate!
  const clkX = 160;
  const clkY = 58;
  drawPixelCircle(ctx, clkX, clkY, 20, 20, "#1C1A42", "#F5C242");
  drawPixelCircle(ctx, clkX, clkY, 14, 14, "#2B2660", "#5EF2FF");
  for (let i = 0; i < 8; i++) {
    const a = t * 0.65 + (i * Math.PI) / 4;
    ctx.fillStyle = "#FFE066";
    ctx.fillRect(Math.round(clkX + Math.cos(a) * 16) - 1, Math.round(clkY + Math.sin(a) * 16) - 1, 2, 2);
  }
  // Clock hands
  ctx.strokeStyle = "#FFF4B8";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(t * 0.9) * 11, clkY + Math.sin(t * 0.9) * 11);
  ctx.moveTo(clkX, clkY);
  ctx.lineTo(clkX + Math.cos(-t * 0.35) * 7, clkY + Math.sin(-t * 0.35) * 7);
  ctx.stroke();

  // Royal Marble Courtyard Floor
  ctx.fillStyle = "#484B6E";
  ctx.fillRect(0, 96, ART_W, ART_H - 96);
  ctx.fillStyle = "#3B3E5E";
  for (let y = 102; y < ART_H; y += 10) {
    ctx.fillRect(0, y, ART_W, 1);
  }

  // Arcane Rune Marble Arena Circle
  drawPixelCircle(ctx, 160, 138, 100, 25, "#312E59", "#60A5FA");
  drawPixelCircle(ctx, 160, 137, 92, 21, "#5A5D85");
  drawPixelCircle(ctx, 160, 137, 76, 16, "#4C4F78", "#93C5FD");
  drawPixelCircle(ctx, 160, 137, 22, 6, "#38BDF8", "#E0F2FE");
}

/** Draw spinning Cotswolds Windmill sails attached directly to the windmill tower's front hub. */
function drawWindmillBlades(ctx: CanvasRenderingContext2D, hubX: number, hubY: number, angle: number) {
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    const tipX = hubX + Math.cos(a) * 19;
    const tipY = hubY + Math.sin(a) * 19;
    const perpX = -Math.sin(a) * 4;
    const perpY = Math.cos(a) * 4;

    // Sail cloth
    ctx.fillStyle = "#F5ECD4";
    ctx.beginPath();
    ctx.moveTo(Math.round(hubX + Math.cos(a) * 4), Math.round(hubY + Math.sin(a) * 4));
    ctx.lineTo(Math.round(tipX), Math.round(tipY));
    ctx.lineTo(Math.round(tipX + perpX), Math.round(tipY + perpY));
    ctx.lineTo(Math.round(hubX + Math.cos(a) * 4 + perpX), Math.round(hubY + Math.sin(a) * 4 + perpY));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#5C3A21";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Wooden spar
    ctx.strokeStyle = "#4A2E1B";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.round(hubX), Math.round(hubY));
    ctx.lineTo(Math.round(tipX), Math.round(tipY));
    ctx.stroke();
  }
  ctx.fillStyle = "#F6C644";
  ctx.fillRect(Math.round(hubX) - 2, Math.round(hubY) - 2, 4, 4);
}

/**
 * 60fps Pixel-Art Sprite-Stacking Battle Arena (installed `sprite-stacking` skill).
 * Single Canvas 2D renderer with 1x art-pixel buffer (320x180) scaled crisply via nearest filtering.
 */
export function BattleSceneStacked({
  level,
  playerHeroId,
  opponentHeroId,
  playerState,
  opponentState,
  playerDashingIn,
  opponentDashingIn,
  activeVfx,
  orbitTurn = 0,
  className,
}: BattleSceneStackedProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stacksRef = useRef<Map<string, LoadedStack>>(new Map());
  const propsRef = useRef({
    level,
    playerHeroId,
    opponentHeroId,
    playerState,
    opponentState,
    playerDashingIn,
    opponentDashingIn,
    activeVfx,
    orbitTurn,
  });
  propsRef.current = {
    level,
    playerHeroId,
    opponentHeroId,
    playerState,
    opponentState,
    playerDashingIn,
    opponentDashingIn,
    activeVfx,
    orbitTurn,
  };

  // Preload required stacks whenever level or heroes change
  useEffect(() => {
    let alive = true;
    const needed = new Set<string>([
      `hero_${playerHeroId}`,
      `hero_${opponentHeroId}`,
      `skill_${playerHeroId}`,
      `skill_${opponentHeroId}`,
      ...MAP_PROPS_BY_LEVEL[level],
    ]);

    for (const name of needed) {
      if (stacksRef.current.has(name)) continue;
      void loadStack(name)
        .then((loaded) => {
          if (alive) stacksRef.current.set(name, loaded);
        })
        .catch((err) => {
          console.error("[BattleSceneStacked] failed loading stack:", name, err);
        });
    }
    return () => {
      alive = false;
    };
  }, [level, playerHeroId, opponentHeroId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = ART_W;
    canvas.height = ART_H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const scratch = new StackScratch();
    const particles: PixelParticle[] = [];
    let activeFlight: ActiveSkillFlight | null = null;
    let lastVfxSeq = -1;
    let revealAge = 0;
    let lastLevel = propsRef.current.level;

    // Smooth continuous actor positions in art pixels (snapped once at final blit!)
    let playerX = 104;
    let oppX = 216;
    let playerFlash = 0;
    let oppFlash = 0;
    let shakeTimer = 0;
    let smokeAccum = 0;

    let rafId = 0;
    let lastTime = performance.now();

    function spawnBurst(x: number, y: number, colors: [string, string, string], count: number, spread = 48) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = spread * (0.4 + Math.random() * 0.85);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.25,
          size: Math.random() > 0.45 ? 2 : 1,
          color: colors[i % colors.length],
          gravity: 85,
        });
      }
    }

    function frame(now: number) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;
      const p = propsRef.current;

      // Reset slice-bloom entrance reveal when map changes
      if (p.level !== lastLevel) {
        lastLevel = p.level;
        revealAge = 0;
        particles.length = 0;
      }
      revealAge = Math.min(1.2, revealAge + dt);
      const reveal = Math.min(1, revealAge / 0.65);

      // Detect newly triggered attack VFX
      if (p.activeVfx && p.activeVfx.seq !== lastVfxSeq) {
        lastVfxSeq = p.activeVfx.seq;
        activeFlight = {
          seq: p.activeVfx.seq,
          heroId: p.activeVfx.heroId,
          attacker: p.activeVfx.attacker,
          age: 0,
          duration: 0.52,
          impactSpawned: false,
        };
      } else if (!p.activeVfx && activeFlight && activeFlight.age >= activeFlight.duration) {
        activeFlight = null;
      }

      // Smooth exponential motion damping (60fps continuous floats)
      const smooth = 1 - Math.exp(-12 * dt);
      const targetPlayerX = p.playerDashingIn ? 168 : p.playerState === "hurt" ? 92 : 104;
      const targetOppX = p.opponentDashingIn ? 152 : p.opponentState === "hurt" ? 228 : 216;
      playerX = lerp(playerX, targetPlayerX, smooth);
      oppX = lerp(oppX, targetOppX, smooth);

      playerFlash = Math.max(0, playerFlash - dt * 3.8);
      oppFlash = Math.max(0, oppFlash - dt * 3.8);
      shakeTimer = Math.max(0, shakeTimer - dt);

      // Advance active skill flight & spawn impact explosion
      if (activeFlight) {
        activeFlight.age += dt;
        const progress = Math.min(1, activeFlight.age / activeFlight.duration);
        if (progress >= 0.42 && !activeFlight.impactSpawned) {
          activeFlight.impactSpawned = true;
          const hitX = activeFlight.attacker === "player" ? oppX : playerX;
          spawnBurst(hitX, 120, SKILL_COLORS[activeFlight.heroId], 18, 66);
          if (activeFlight.attacker === "player") oppFlash = 1;
          else playerFlash = 1;
          shakeTimer = 0.22;
        }
        if (activeFlight.age >= activeFlight.duration) {
          activeFlight = null;
        }
      }

      // Ambient A1 cottage chimney smoke puffs
      if (p.level === "A1") {
        smokeAccum += dt;
        if (smokeAccum > 0.36) {
          smokeAccum = 0;
          particles.push({
            x: 278,
            y: 66,
            vx: 4 + Math.random() * 4,
            vy: -12 - Math.random() * 6,
            life: 0,
            maxLife: 1.5,
            size: 3,
            color: "rgba(255,252,245,0.72)",
            gravity: -2,
          });
        }
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      // 1. Paint pixel-art European backdrop onto 320x180 canvas
      ctx!.save();
      ctx!.imageSmoothingEnabled = false;
      if (shakeTimer > 0) {
        const mag = shakeTimer * 14;
        ctx!.translate(Math.round((Math.random() - 0.5) * mag), Math.round((Math.random() - 0.5) * mag));
      }
      drawEuropeanBackdrop(ctx!, p.level, t);
      ctx!.restore();

      // 2. Grab art pixel buffer & collect ALL Y-sorted sprite stacks!
      const frameImg = ctx!.getImageData(0, 0, ART_W, ART_H);
      const dst32 = new Uint32Array(frameImg.data.buffer);

      type RenderJob = {
        sortY: number;
        draw: () => void;
      };
      const jobs: RenderJob[] = [];
      const stacks = stacksRef.current;

      const pushStack = (
        stackName: string,
        sortY: number,
        opts: Parameters<typeof blitStackToArtBuffer>[4],
      ) => {
        const st = stacks.get(stackName);
        if (!st) return;
        jobs.push({
          sortY,
          draw: () => blitStackToArtBuffer(dst32, ART_W, ART_H, st, opts, scratch),
        });
      };

      // Map-specific European stacked landmarks & animated props
      if (p.level === "A1") {
        pushStack("prop_windmill", 104, {
          x: 56,
          y: 104,
          turn: -0.25 + p.orbitTurn * 0.25,
          scale: 0.92,
          reveal,
        });
        pushStack("prop_cottage", 106, {
          x: 266,
          y: 106,
          turn: -0.35 + p.orbitTurn * 0.25,
          scale: 0.92,
          reveal,
        });
        pushStack("prop_autumn_tree", 112, {
          x: 22,
          y: 112,
          turn: 0.4,
          scale: 0.85,
          swayAmp: 2.2,
          swayPhase: t * 2.1,
          reveal,
        });
        pushStack("prop_oak", 114, {
          x: 298,
          y: 114,
          turn: -0.5,
          scale: 0.88,
          swayAmp: 2.4,
          swayPhase: t * 1.9 + 1.2,
          reveal,
        });
        pushStack("prop_lamp", 120, {
          x: 112,
          y: 120,
          turn: 0,
          scale: 0.72,
          reveal,
        });
        pushStack("prop_lamp", 120, {
          x: 208,
          y: 120,
          turn: 0,
          scale: 0.72,
          reveal,
        });
      } else if (p.level === "A2") {
        pushStack("prop_big_ben", 108, {
          x: 54,
          y: 108,
          turn: -0.35 + p.orbitTurn * 0.2,
          scale: 0.95,
          reveal,
        });
        // Animated Thames sightseeing cruisers gliding nose-first along River Thames!
        const boat1X = ((t * 16) % (ART_W + 60)) - 30;
        pushStack("prop_thames_boat", 98, {
          x: boat1X,
          y: 98 + Math.sin(t * 2.6) * 1.1,
          turn: -Math.PI / 2, // +y nose rotated to face +x (right)
          scale: 0.68,
          shadow: false,
          leanX: Math.sin(t * 3.1) * 1.2,
        });
        const boat2X = ART_W + 30 - ((t * 12 + 170) % (ART_W + 60));
        pushStack("prop_thames_boat", 107, {
          x: boat2X,
          y: 107 + Math.cos(t * 2.4) * 1.1,
          turn: Math.PI / 2, // +y nose rotated to face -x (left)
          scale: 0.74,
          shadow: false,
          leanX: Math.cos(t * 2.9) * 1.2,
        });
        pushStack("prop_phone_booth", 124, {
          x: 274,
          y: 124,
          turn: -0.42 + p.orbitTurn * 0.2,
          scale: 0.85,
          reveal,
        });
        pushStack("prop_lamp", 122, { x: 96, y: 122, turn: 0, scale: 0.72, reveal });
        pushStack("prop_lamp", 122, { x: 226, y: 122, turn: 0, scale: 0.72, reveal });
      } else if (p.level === "B1") {
        pushStack("prop_oxford_dome", 104, {
          x: 160,
          y: 104,
          turn: t * 0.14 + p.orbitTurn * 0.3,
          scale: 0.92,
          reveal,
        });
        // 2 Bobbing golden chandeliers
        pushStack("prop_chandelier", 76, {
          x: 64,
          y: 76,
          turn: t * 0.4,
          scale: 0.85,
          floatZ: 18 + Math.sin(t * 2.2) * 2.5,
          shadow: false,
        });
        pushStack("prop_chandelier", 76, {
          x: 256,
          y: 76,
          turn: -t * 0.4,
          scale: 0.85,
          floatZ: 18 + Math.cos(t * 2.2) * 2.5,
          shadow: false,
        });
        // 3 Hovering rotating ancient Grimoire Spellbooks!
        pushStack("prop_spellbook", 116, {
          x: 42,
          y: 116,
          turn: t * 1.15,
          scale: 0.76,
          floatZ: 14 + Math.sin(t * 2.8) * 3.5,
        });
        pushStack("prop_spellbook", 118, {
          x: 278,
          y: 118,
          turn: -t * 1.1 + 1.2,
          scale: 0.76,
          floatZ: 14 + Math.sin(t * 2.6 + 2) * 3.5,
        });
      } else {
        // B2: European Royal Citadel
        pushStack("prop_citadel_tower", 108, {
          x: 46,
          y: 108,
          turn: -0.25 + p.orbitTurn * 0.2,
          scale: 0.92,
          reveal,
        });
        pushStack("prop_citadel_tower", 108, {
          x: 274,
          y: 108,
          turn: 0.25 + p.orbitTurn * 0.2,
          scale: 0.92,
          reveal,
        });
        // Rotating Arcane Crystal Rune Pylons
        pushStack("prop_crystal_pylon", 122, {
          x: 84,
          y: 122,
          turn: t * 1.25,
          scale: 0.8,
          floatZ: 3 + Math.sin(t * 3.1) * 2.5,
          reveal,
        });
        pushStack("prop_crystal_pylon", 122, {
          x: 236,
          y: 122,
          turn: -t * 1.25,
          scale: 0.8,
          floatZ: 3 + Math.cos(t * 3.1) * 2.5,
          reveal,
        });
      }

      // Player Hero (left side, facing right-forward toward opponent)
      const pBreath = Math.sin(t * 3.6);
      const pTurnBase = -0.88 + p.orbitTurn;
      const pTurn =
        p.playerState === "attack"
          ? pTurnBase - 0.55 + Math.sin(t * 26) * 0.4
          : p.playerState === "ko"
            ? pTurnBase + 1.1
            : pTurnBase + Math.sin(t * 1.6) * 0.14;
      const pLean =
        p.playerDashingIn || p.playerState === "attack"
          ? 7.5
          : p.playerState === "hurt"
            ? -6.5
            : p.playerState === "ko"
              ? -14
              : pBreath * 0.8;
      const pFloat = p.playerState === "dash" ? 4 : p.playerState === "ko" ? 0 : Math.max(0, pBreath * 1.4);

      pushStack(`hero_${p.playerHeroId}`, 138, {
        x: playerX,
        y: 138,
        turn: pTurn,
        scale: 1.08,
        leanX: pLean,
        floatZ: pFloat,
        flash: playerFlash,
        flashRgb: [255, 110, 110],
      });

      // Opponent Hero (right side, facing left-forward toward player)
      const oBreath = Math.sin(t * 3.4 + 1.1);
      const oTurnBase = 0.88 + p.orbitTurn;
      const oTurn =
        p.opponentState === "attack"
          ? oTurnBase + 0.55 - Math.sin(t * 26) * 0.4
          : p.opponentState === "ko"
            ? oTurnBase - 1.1
            : oTurnBase + Math.sin(t * 1.5 + 1.4) * 0.14;
      const oLean =
        p.opponentDashingIn || p.opponentState === "attack"
          ? -7.5
          : p.opponentState === "hurt"
            ? 6.5
            : p.opponentState === "ko"
              ? 14
              : -oBreath * 0.8;
      const oFloat = p.opponentState === "dash" ? 4 : p.opponentState === "ko" ? 0 : Math.max(0, oBreath * 1.4);

      pushStack(`hero_${p.opponentHeroId}`, 138.5, {
        x: oppX,
        y: 138,
        turn: oTurn,
        scale: 1.08,
        leanX: oLean,
        floatZ: oFloat,
        flash: oppFlash,
        flashRgb: [255, 255, 255],
      });

      // Active Sprite-Stacked Skill VFX flying & spinning across the arena!
      if (activeFlight) {
        const u = Math.min(1, activeFlight.age / activeFlight.duration);
        const ease = 1 - Math.pow(1 - Math.min(1, u / 0.55), 3);
        const fromX = activeFlight.attacker === "player" ? playerX + 12 : oppX - 12;
        const toX = activeFlight.attacker === "player" ? oppX : playerX;
        const fxX = lerp(fromX, toX, ease);
        const fxArc = Math.sin(Math.min(1, u / 0.65) * Math.PI) * 14;
        const dirSign = activeFlight.attacker === "player" ? 1 : -1;
        const fxScale = u < 0.7 ? 0.95 + u * 0.45 : Math.max(0.25, 1.35 * (1 - (u - 0.7) / 0.3));
        const fxTurn =
          activeFlight.heroId === "axe" || activeFlight.heroId === "mage"
            ? t * 14 * dirSign
            : dirSign > 0
              ? -Math.PI / 2
              : Math.PI / 2;

        pushStack(`skill_${activeFlight.heroId}`, 148, {
          x: fxX,
          y: 136,
          turn: fxTurn,
          scale: fxScale,
          floatZ: 10 + fxArc,
          outline: true,
          outlineColor: packABGR(255, 252, 232, 255),
          shadow: false,
        });
      }

      // Y-sort whole stacks by ground contact Y (SKILL.md rule: never interleave slices!)
      jobs.sort((a, b) => a.sortY - b.sortY);
      for (const job of jobs) job.draw();

      // Blit final stacked pixel buffer back onto 320x180 canvas
      ctx!.putImageData(frameImg, 0, 0);

      // Draw crisp animated Cotswolds Windmill sails on top of windmill front hub
      if (p.level === "A1" && reveal > 0.7) {
        drawWindmillBlades(ctx!, 58, 72, t * 1.15);
      }

      // Draw impact star flare & pixel particles on top
      if (activeFlight && activeFlight.age >= activeFlight.duration * 0.38 && activeFlight.age <= activeFlight.duration * 0.78) {
        const hitX = Math.round(activeFlight.attacker === "player" ? oppX : playerX);
        const hitY = 122;
        const pulse = 1 - Math.abs((activeFlight.age / activeFlight.duration - 0.55) / 0.22);
        const arm = Math.round(14 * Math.max(0.2, pulse));
        const cols = SKILL_COLORS[activeFlight.heroId];
        ctx!.fillStyle = cols[1];
        ctx!.fillRect(hitX - arm, hitY - 2, arm * 2, 4);
        ctx!.fillRect(hitX - 2, hitY - arm, 4, arm * 2);
        ctx!.fillStyle = cols[0];
        ctx!.fillRect(hitX - Math.round(arm * 0.6), hitY - 1, Math.round(arm * 1.2), 2);
        ctx!.fillRect(hitX - 1, hitY - Math.round(arm * 0.6), 2, Math.round(arm * 1.2));
      }

      for (const pt of particles) {
        ctx!.fillStyle = pt.color;
        ctx!.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }

      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={ART_W}
      height={ART_H}
      style={{ imageRendering: "pixelated" }}
      className={className}
      aria-label="Sân đấu Sprite-Stacking 3D phong cách Châu Âu"
    />
  );
}
