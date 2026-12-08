"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { CefrLevel } from "@/types/content";
import { AnimatedMapBg } from "../maps/AnimatedMapBg";
import { ChibiFighter } from "../sprites/ChibiFighter";
import type { ActiveTurnFx, FighterState, HeroId } from "../types";
import { createFighterRig3D, updateFighterRig3D, type FighterRig3D } from "./chibi-3d";
import { buildMap3D, type BuiltMap3D } from "./maps-3d";
import { createToonContext, disposeGroup, type ToonContext } from "./toon-materials";
import { BattleVfx3DManager } from "./vfx-3d";

export interface BattleScene3DProps {
  level: CefrLevel;
  playerHeroId: HeroId;
  opponentHeroId: HeroId;
  playerAttackStyle: "melee" | "ranged";
  opponentAttackStyle: "melee" | "ranged";
  playerState: FighterState;
  opponentState: FighterState;
  playerDashingIn: boolean;
  opponentDashingIn: boolean;
  activeVfx: ActiveTurnFx | null;
  className?: string;
}

const HOME_X = 1.75;
const BASE_CAM_POS = new THREE.Vector3(0, 4.35, 13.6);
const BASE_CAM_TARGET = new THREE.Vector3(0, 0.72, -1.1);

interface SceneRuntime {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  ambientLight: THREE.AmbientLight;
  sunLight: THREE.DirectionalLight;
  tc: ToonContext;
  map: BuiltMap3D;
  playerRig: FighterRig3D;
  oppRig: FighterRig3D;
  vfx: BattleVfx3DManager;
  sharedMats: Set<THREE.Material>;
  camOffset: { x: number; y: number; zoom: number };
}

/**
 * Sân khấu WebGL 3D Toon-Shading 60fps bằng Three.js + GSAP:
 * - 1 WebGL context duy nhất cho cả bản đồ 3D, 2 nhân vật chibi 3D khớp xương & hệ thống VFX 3D.
 * - Đổi map / đổi nhân vật mượt mà không tạo lại renderer, dọn bộ nhớ GPU sạch khi unmount.
 * - Tự động fallback về 2D SVG nếu trình duyệt tắt WebGL.
 */
export function BattleScene3D({
  level,
  playerHeroId,
  opponentHeroId,
  playerAttackStyle,
  opponentAttackStyle,
  playerState,
  opponentState,
  playerDashingIn,
  opponentDashingIn,
  activeVfx,
  className = "absolute inset-0 h-full w-full",
}: BattleScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<SceneRuntime | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Refs đồng bộ state vào vòng lặp requestAnimationFrame mà không re-mount WebGL
  const stateRef = useRef({
    playerState,
    opponentState,
  });
  stateRef.current = { playerState, opponentState };

  const prevVfxSeqRef = useRef<number>(-1);
  const prevPDashRef = useRef(false);
  const prevODashRef = useRef(false);
  const prevPKoRef = useRef(false);
  const prevOKoRef = useRef(false);

  // 1. Khởi tạo WebGLRenderer + Scene + Camera + Lighting + Vòng lặp 60fps 1 lần duy nhất
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 90);
    camera.position.copy(BASE_CAM_POS);
    camera.lookAt(BASE_CAM_TARGET);

    const tc = createToonContext();
    const sharedMats = new Set<THREE.Material>([tc.outlineMat]);

    // Ánh sáng cel-shaded rõ nét (ánh sáng môi trường sáng + 1 nguồn nắng chính tạo 2-3 mảng sắc độ sạch)
    const ambientLight = new THREE.AmbientLight(0xf4fbf9, 1.35);
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b6e52, 0.55);
    const sunLight = new THREE.DirectionalLight(0xfff8e7, 1.55);
    sunLight.position.set(-7, 14, 10);
    scene.add(ambientLight, hemiLight, sunLight);

    const map = buildMap3D(level, tc);
    scene.background = new THREE.Color(map.skyTop);
    ambientLight.color.setHex(map.ambientHex);
    sunLight.color.setHex(map.sunHex);
    scene.add(map.group);

    const playerRig = createFighterRig3D(playerHeroId, tc);
    playerRig.root.position.set(-HOME_X, 0, 0.15);
    scene.add(playerRig.root);

    const oppRig = createFighterRig3D(opponentHeroId, tc);
    oppRig.root.position.set(HOME_X, 0, 0.15);
    scene.add(oppRig.root);

    const vfx = new BattleVfx3DManager(level);
    scene.add(vfx.group);

    const runtime: SceneRuntime = {
      scene,
      camera,
      renderer,
      ambientLight,
      sunLight,
      tc,
      map,
      playerRig,
      oppRig,
      vfx,
      sharedMats,
      camOffset: { x: 0, y: 0, zoom: 0 },
    };
    runtimeRef.current = runtime;

    const resize = () => {
      const w = host.clientWidth || 960;
      const h = host.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const shakeScale = reducedMotion ? 0.35 : 1;

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      // Giới hạn dt an toàn (không bao giờ bằng 0 để VFX & hoạt ảnh chiến đấu không bao giờ bị đóng băng!)
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      const rt = runtimeRef.current;
      if (!rt) return;

      rt.map.update(elapsed);
      updateFighterRig3D(rt.playerRig, stateRef.current.playerState, elapsed, dt, 1);
      updateFighterRig3D(rt.oppRig, stateRef.current.opponentState, elapsed, dt, -1);

      const celebrating =
        stateRef.current.playerState === "victory" || stateRef.current.opponentState === "victory";
      rt.vfx.update(dt, celebrating);

      // Cập nhật camera từ thị sai 3D nhẹ (giúp cảm nhận rõ chiều sâu map 3D) + offset GSAP khi trúng đòn
      const parallaxX = Math.sin(elapsed * 0.42) * 0.46;
      const parallaxY = Math.cos(elapsed * 0.3) * 0.14;
      rt.camera.position.set(
        BASE_CAM_POS.x + parallaxX + rt.camOffset.x * shakeScale,
        BASE_CAM_POS.y + parallaxY + rt.camOffset.y * shakeScale,
        BASE_CAM_POS.z - rt.camOffset.zoom * shakeScale,
      );
      rt.camera.lookAt(
        BASE_CAM_TARGET.x + rt.camOffset.x * 0.35 * shakeScale,
        BASE_CAM_TARGET.y,
        BASE_CAM_TARGET.z,
      );

      rt.renderer.render(rt.scene, rt.camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      const rt = runtimeRef.current;
      runtimeRef.current = null;
      if (rt) {
        gsap.killTweensOf(rt.playerRig.root.position);
        gsap.killTweensOf(rt.oppRig.root.position);
        gsap.killTweensOf(rt.camOffset);
        const mats = new Set<THREE.Material>([tc.outlineMat, ...tc.matCache.values()]);
        disposeGroup(rt.map.group, mats);
        disposeGroup(rt.playerRig.root, mats);
        disposeGroup(rt.oppRig.root, mats);
        rt.vfx.dispose();
      }
      tc.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // Khởi tạo renderer đúng 1 lần; đổi map & hero được xử lý riêng bên dưới
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Đổi bản đồ 3D mượt mà khi chọn level khác
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const mats = new Set<THREE.Material>([rt.tc.outlineMat, ...rt.tc.matCache.values()]);
    rt.scene.remove(rt.map.group);
    disposeGroup(rt.map.group, mats);

    const nextMap = buildMap3D(level, rt.tc);
    rt.map = nextMap;
    rt.scene.background = new THREE.Color(nextMap.skyTop);
    rt.ambientLight.color.setHex(nextMap.ambientHex);
    rt.sunLight.color.setHex(nextMap.sunHex);
    rt.scene.add(nextMap.group);
    rt.vfx.setLevel(level);
  }, [level]);

  // 3. Đổi nhân vật người chơi 3D (dọn sạch tween & hiệu ứng cũ để không bao giờ tồn đọng)
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt || rt.playerRig.heroId === playerHeroId) return;
    gsap.killTweensOf(rt.playerRig.root.position);
    prevPDashRef.current = false;
    rt.vfx.clearCombat();
    const mats = new Set<THREE.Material>([rt.tc.outlineMat, ...rt.tc.matCache.values()]);
    rt.scene.remove(rt.playerRig.root);
    disposeGroup(rt.playerRig.root, mats);

    const nextRig = createFighterRig3D(playerHeroId, rt.tc);
    nextRig.root.position.set(-HOME_X, 0, 0.15);
    rt.playerRig = nextRig;
    rt.scene.add(nextRig.root);
  }, [playerHeroId]);

  // 4. Đổi nhân vật đối thủ 3D
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt || rt.oppRig.heroId === opponentHeroId) return;
    gsap.killTweensOf(rt.oppRig.root.position);
    const mats = new Set<THREE.Material>([rt.tc.outlineMat, ...rt.tc.matCache.values()]);
    rt.scene.remove(rt.oppRig.root);
    disposeGroup(rt.oppRig.root, mats);

    const nextRig = createFighterRig3D(opponentHeroId, rt.tc);
    nextRig.root.position.set(HOME_X, 0, 0.15);
    rt.oppRig = nextRig;
    rt.scene.add(nextRig.root);
  }, [opponentHeroId]);

  // 5. GSAP điều khiển lao tới / bật nhảy lùi về mượt mà trên trục X-Y 3D + bụi chạy
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const pos = rt.playerRig.root.position;
    gsap.killTweensOf(pos);
    const targetX = playerDashingIn ? (playerAttackStyle === "melee" ? 0.5 : -0.95) : -HOME_X;
    if (playerDashingIn && !prevPDashRef.current) {
      rt.vfx.spawnDashDust(pos.x, 1);
    }
    prevPDashRef.current = playerDashingIn;

    if (playerDashingIn) {
      gsap.to(pos, {
        x: targetX,
        y: 0,
        duration: 0.17,
        ease: "power3.out",
      });
    } else {
      const tl = gsap.timeline();
      tl.to(pos, { x: targetX, duration: 0.28, ease: "power2.out" }, 0);
      if (Math.abs(pos.x - targetX) > 0.25) {
        tl.to(pos, { y: 0.24, duration: 0.12, ease: "power2.out" }, 0)
          .to(pos, { y: 0, duration: 0.16, ease: "power2.in" }, 0.12);
      } else {
        pos.y = 0;
      }
    }
  }, [playerDashingIn, playerAttackStyle, playerHeroId]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const pos = rt.oppRig.root.position;
    gsap.killTweensOf(pos);
    const targetX = opponentDashingIn ? (opponentAttackStyle === "melee" ? -0.5 : 0.95) : HOME_X;
    if (opponentDashingIn && !prevODashRef.current) {
      rt.vfx.spawnDashDust(pos.x, -1);
    }
    prevODashRef.current = opponentDashingIn;

    if (opponentDashingIn) {
      gsap.to(pos, {
        x: targetX,
        y: 0,
        duration: 0.17,
        ease: "power3.out",
      });
    } else {
      const tl = gsap.timeline();
      tl.to(pos, { x: targetX, duration: 0.28, ease: "power2.out" }, 0);
      if (Math.abs(pos.x - targetX) > 0.25) {
        tl.to(pos, { y: 0.24, duration: 0.12, ease: "power2.out" }, 0)
          .to(pos, { y: 0, duration: 0.16, ease: "power2.in" }, 0.12);
      } else {
        pos.y = 0;
      }
    }
  }, [opponentDashingIn, opponentAttackStyle, opponentHeroId]);

  // 6. Kích hoạt VFX 3D + rung & micro-zoom camera GSAP khi đòn đánh trúng
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt || !activeVfx || activeVfx.seq === prevVfxSeqRef.current) return;
    prevVfxSeqRef.current = activeVfx.seq;

    const targetX =
      activeVfx.attacker === "player"
        ? rt.oppRig.root.position.x
        : rt.playerRig.root.position.x;
    rt.vfx.spawnSkill(activeVfx, targetX);

    const dir = activeVfx.attacker === "player" ? 1 : -1;
    const power = activeVfx.isCrit ? 1.4 : 0.95;
    gsap.killTweensOf(rt.camOffset);
    const tl = gsap.timeline();
    tl.to(rt.camOffset, {
      x: -0.16 * power * dir,
      y: 0.08 * power,
      zoom: activeVfx.isCrit ? 0.58 : 0.24,
      duration: 0.055,
      ease: "power2.out",
    })
      .to(rt.camOffset, { x: 0.13 * power * dir, y: -0.06 * power, duration: 0.055 })
      .to(rt.camOffset, { x: -0.07 * power * dir, y: 0.03 * power, duration: 0.05 })
      .to(rt.camOffset, { x: 0, y: 0, zoom: 0, duration: 0.22, ease: "power2.out" });
  }, [activeVfx]);

  // 7. Bụi & sỏi K.O. + Confetti thắng trận
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (playerState === "ko" && !prevPKoRef.current) {
      rt.vfx.spawnKoBurst(rt.playerRig.root.position.x);
    }
    prevPKoRef.current = playerState === "ko";
  }, [playerState]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (opponentState === "ko" && !prevOKoRef.current) {
      rt.vfx.spawnKoBurst(rt.oppRig.root.position.x);
    }
    prevOKoRef.current = opponentState === "ko";
  }, [opponentState]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (playerState === "victory" || opponentState === "victory") {
      rt.vfx.spawnConfettiBurst(26);
    } else if (
      playerState === "idle" &&
      opponentState === "idle" &&
      (prevPKoRef.current || prevOKoRef.current)
    ) {
      rt.vfx.clearCombat();
    }
  }, [playerState, opponentState]);

  // Fallback nhẹ sang SVG nếu thiết bị tắt WebGL
  if (webglFailed) {
    return (
      <div className={className}>
        <AnimatedMapBg level={level} className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute bottom-[45.5%] left-[39%] z-10 h-[20.5%] aspect-[120/106] -translate-x-1/2">
          <ChibiFighter heroId={playerHeroId} state={playerState} facing="right" className="h-full w-full" />
        </div>
        <div className="pointer-events-none absolute bottom-[45.5%] left-[61%] z-10 h-[20.5%] aspect-[120/106] -translate-x-1/2">
          <ChibiFighter heroId={opponentHeroId} state={opponentState} facing="left" className="h-full w-full" />
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={className} aria-label="Đấu trường 3D Cel-Shaded" />;
}
