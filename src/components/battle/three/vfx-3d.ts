import * as THREE from "three";
import type { CefrLevel } from "@/types/content";
import type { ActiveTurnFx } from "../types";

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  baseScale: number;
  /** Hệ số thu/phóng mượt từ lúc sinh -> đỉnh -> tan biến */
  scaleMode: "pop-shrink" | "puff-fade" | "steady" | "streak";
  swayPhase?: number;
  alignToVelocity?: boolean;
  kind: "ambient" | "combat" | "confetti";
}

interface SlashEffect3D {
  group: THREE.Group;
  life: number;
  maxLife: number;
  update: (t: number) => void;
}

const AMBIENT_HEX: Record<CefrLevel, number[]> = {
  A1: [0xfde68a, 0xfbbf24, 0xfca5a5, 0xffffff, 0x86efac], // Lá sồi thu vàng & hạt bồ công anh Cotswolds
  A2: [0xfef08a, 0xffffff, 0x93c5fd],                     // Tia nắng hoàng hôn sông Thames
  B1: [0xfef08a, 0xf59e0b, 0xfdba74],                     // Bụi nến vàng ấm thư viện Oxford
  B2: [0xfef9c3, 0x93c5fd, 0xfde047, 0xffffff],           // Ánh sao & bông tuyết đỉnh Alps
};

const CONFETTI_HEX = [0xfacc15, 0xfb7185, 0x34d399, 0x60a5fa, 0xf97316, 0xfaf6ee];

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function easeOutCubic(t: number): number {
  const k = 1 - Math.max(0, Math.min(1, t));
  return 1 - k * k * k;
}

function easeOutQuart(t: number): number {
  const k = 1 - Math.max(0, Math.min(1, t));
  return 1 - k * k * k * k;
}

/**
 * Tạo dải chém lưỡi liềm 3D thuôn nhọn 2 đầu (KHÔNG bị cắt vuông cứng như RingGeometry)
 * với chuyển màu vertex color mượt từ lõi sáng rực sang đuôi phai trong suốt.
 */
function createCrescentSlashGeo(
  innerR: number,
  outerR: number,
  arcAngle: number,
  segments = 32,
  headHex = 0xffffff,
  tailHex = 0x67e8f9,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const headCol = new THREE.Color(headHex);
  const tailCol = new THREE.Color(tailHex);
  const tmpCol = new THREE.Color();

  const startAngle = -arcAngle / 2;
  const maxThickness = outerR - innerR;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments; // 0 = đuôi chém, 1 = mũi chém
    const ang = startAngle + u * arcAngle;

    // Độ dày thuôn nhọn 2 đầu, dày nhất ở khoảng 65% gần đầu kiếm (hình trăng khuyết sắc nét)
    const tipTaper = Math.sin(u * Math.PI);
    const frontBias = Math.pow(u, 0.35);
    const thickness = maxThickness * Math.pow(tipTaper, 0.72) * (0.45 + 0.55 * frontBias);

    const rOut = innerR + maxThickness * 0.55 + thickness * 0.5;
    const rIn = Math.max(0.05, rOut - thickness);

    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    // Chút cong chiều sâu Z để vệt chém ôm 3D quanh nhân vật
    const zCurve = Math.sin(u * Math.PI) * 0.14;

    positions.push(cos * rIn, sin * rIn, zCurve * 0.5);
    positions.push(cos * rOut, sin * rOut, zCurve);

    // Màu chuyển từ đuôi -> đầu sáng rực (sử dụng AdditiveBlending nên tối dần = trong suốt tự nhiên!)
    const energy = Math.pow(tipTaper, 0.55) * (0.28 + 0.72 * u);
    tmpCol.copy(tailCol).lerp(headCol, Math.pow(u, 1.35) * 0.85);
    colors.push(tmpCol.r * energy * 0.72, tmpCol.g * energy * 0.72, tmpCol.b * energy * 0.72);
    colors.push(tmpCol.r * energy, tmpCol.g * energy, tmpCol.b * energy);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Tạo tia chém thẳng thuôn nhọn 2 đầu kiểu anime (cho Sát thủ X-slash & tia va chạm). */
function createTaperedBladeGeo(length: number, width: number): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const halfW = width * 0.5;
  const positions = new Float32Array([
    -halfL, 0, 0,
    -halfL * 0.35, halfW, 0,
    -halfL * 0.35, -halfW, 0,
    halfL * 0.35, halfW, 0,
    halfL * 0.35, -halfW, 0,
    halfL, 0, 0,
  ]);
  const indices = [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

/** Ngôi sao 4 cánh va chạm sắc nét (impact star flare). */
function createImpactStarGeo(outerR: number, innerR: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/** Thu hồi sạch geometry + material duy nhất (tránh dispose trùng hoặc rò rỉ GPU). */
function disposeObjectGroup(group: THREE.Group): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geos.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => mats.add(m));
      } else {
        mats.add(obj.material);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

/**
 * Hệ thống VFX 3D 60fps mượt mà, tự dọn sạch tuyệt đối (zero leftover meshes):
 * - Dải chém lưỡi liềm thuôn nhọn 2 đầu có vertex-color fade thay vì RingGeometry cứng.
 * - Bụi chạy & bụi mặt đất nhỏ gọn sát đế giày, tan biến mượt sau ~0.35s, không bao giờ che nhân vật.
 * - Tia lửa thuôn dài xoay theo hướng bay + ngôi sao va chạm 4 cánh sắc nét.
 * - Hỗ trợ clearCombat() ngay khi đổi tướng / đổi map / bắt đầu trận mới.
 */
export class BattleVfx3DManager {
  readonly group = new THREE.Group();
  private particles: Particle3D[] = [];
  private slashes: SlashEffect3D[] = [];
  private level: CefrLevel;
  private ambientTimer = 0;
  private confettiTimer = 0;

  // Shared geometries cho hạt (zero allocation mỗi frame)
  private readonly dustGeo = new THREE.SphereGeometry(0.11, 10, 8);
  private readonly fireGeo = new THREE.SphereGeometry(0.15, 12, 10);
  private readonly streakGeo = createTaperedBladeGeo(0.42, 0.085);
  private readonly rockGeo = new THREE.DodecahedronGeometry(0.095, 0);
  private readonly petalGeo = new THREE.PlaneGeometry(0.16, 0.1);
  private readonly confettiGeo = new THREE.PlaneGeometry(0.17, 0.11);

  constructor(level: CefrLevel) {
    this.level = level;
    for (let i = 0; i < 14; i++) this.spawnAmbient(true);
  }

  setLevel(level: CefrLevel): void {
    this.level = level;
    this.clearCombat();
  }

  /** Xóa sạch ngay lập tức toàn bộ hiệu ứng chiến đấu (giữ nguyên cánh hoa môi trường). */
  clearCombat(): void {
    for (const s of this.slashes) {
      this.group.remove(s.group);
      disposeObjectGroup(s.group);
    }
    this.slashes = [];

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.kind !== "ambient") {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  /** Tạo làn bụi nhẹ sát mặt đất phía sau gót chân khi lao tới */
  spawnDashDust(x: number, dir: 1 | -1): void {
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfaf6ee : 0xe5dcc6,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.dustGeo, mat);
      mesh.position.set(x - dir * rand(0.15, 0.42), rand(0.06, 0.16), rand(-0.18, 0.18));
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: -dir * rand(1.4, 2.8),
        vy: rand(0.25, 0.75),
        vz: rand(-0.35, 0.35),
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        maxLife: rand(0.24, 0.38),
        gravity: 0.4,
        drag: 0.88,
        baseScale: rand(0.55, 0.95),
        scaleMode: "puff-fade",
        kind: "combat",
      });
    }
  }

  /** Tung hiệu ứng Skill 3D phong cách Châu Âu đúng từng lớp nhân vật */
  spawnSkill(fx: ActiveTurnFx, targetX: number): void {
    const dir = fx.attacker === "player" ? 1 : -1;
    const isCrit = fx.isCrit;

    if (fx.heroId === "knight") {
      // Thánh Kiếm Excalibur: cung chém hoàng kim rực rỡ + sao chữ thập hoàng gia
      this.addKnightArc(targetX - dir * 0.25, dir, isCrit);
      this.addImpactFlash(targetX, 0.95, 0xfde047, 1.05);
      this.spawnSparkStreaks(targetX, 0.95, [0xffffff, 0xfef08a, 0xf59e0b], 11, dir);
      this.spawnGroundDust(targetX, 4);
    } else if (fx.heroId === "mage") {
      // Tinh Cầu Học Viện Oxford: vòm thiên văn lam-vàng + vòng hoàng đạo xoay + cầu sao bùng nổ
      this.addMageDome(targetX, isCrit);
      this.spawnMageExplosion(targetX, 0.92, isCrit);
      this.addImpactFlash(targetX, 0.95, 0x93c5fd, 1.1);
      this.spawnSparkStreaks(targetX, 1.0, [0xffffff, 0x60a5fa, 0xfef08a, 0xf59e0b], 12, dir);
    } else if (fx.heroId === "axe") {
      // Búa Sấm Cao Nguyên Bắc Âu: nhát bổ sấm vàng-lam + sóng chấn động đá cổ + mảnh đá vỡ
      this.addAxeCleave(targetX - dir * 0.18, dir, isCrit);
      this.addImpactFlash(targetX, 0.78, 0x38bdf8, 1.05);
      this.spawnAxeDebris(targetX);
      this.spawnGroundDust(targetX, 6);
      this.spawnSparkStreaks(targetX, 0.88, [0xfef08a, 0x38bdf8, 0xf97316, 0xffffff], 11, dir);
    } else {
      // Liên Kích Ngự Lâm Quân: song kiếm liễu X xanh lam-vàng sâm-panh sắc lẹm
      this.addAssassinCross(targetX, dir, isCrit);
      this.addImpactFlash(targetX, 0.92, 0x60a5fa, 0.98);
      this.spawnSparkStreaks(targetX, 0.95, [0xffffff, 0x38bdf8, 0xfde047], 12, dir);
      this.spawnGroundDust(targetX, 3);
    }
  }

  /** Bụi & sỏi văng gọn khi bị K.O. ngã đập xuống cát */
  spawnKoBurst(x: number): void {
    this.spawnGroundDust(x, 6);
    this.spawnAxeDebris(x);
  }

  /** Chớp sao 4 cánh + vòng sóng mỏng ngay tâm điểm va chạm */
  private addImpactFlash(x: number, y: number, color: number, scaleMult: number): void {
    const g = new THREE.Group();
    g.position.set(x, y, 0.58);

    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const star = new THREE.Mesh(createImpactStarGeo(0.75 * scaleMult, 0.13 * scaleMult), starMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42 * scaleMult, 0.56 * scaleMult, 28), ringMat);
    g.add(ring, star);
    this.group.add(g);

    this.slashes.push({
      group: g,
      life: 0,
      maxLife: 0.26,
      update(t) {
        const e = easeOutQuart(t);
        star.scale.setScalar(0.35 + e * 0.95);
        star.rotation.z = t * 0.65;
        starMat.opacity = Math.max(0, (1 - t) * (1 - t) * 0.98);

        ring.scale.setScalar(0.3 + e * 1.65);
        ringMat.opacity = Math.max(0, (1 - t) * 0.85);
      },
    });
  }

  /** Vệt chém lưỡi liềm trắng-xanh quét vòng cung cực mượt của Kỵ sĩ */
  private addKnightArc(x: number, dir: 1 | -1, isCrit: boolean): void {
    const g = new THREE.Group();
    g.position.set(x, 0.98, 0.42);
    if (dir < 0) g.scale.x = -1;

    const outerMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const outerGeo = createCrescentSlashGeo(
      1.12,
      1.78,
      Math.PI * 1.05,
      36,
      0xffffff,
      0xf59e0b,
    );
    const coreGeo = createCrescentSlashGeo(
      1.3,
      1.66,
      Math.PI * 0.86,
      32,
      0xffffff,
      0xfef08a,
    );

    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.z = 0.04;
    g.add(outerMesh, coreMesh);
    this.group.add(g);

    const maxScale = isCrit ? 1.18 : 1.04;
    this.slashes.push({
      group: g,
      life: 0,
      maxLife: 0.38,
      update(t) {
        const e = easeOutCubic(t);
        const s = 0.58 + e * 0.52 * maxScale;
        g.scale.set(dir * s, s, s);
        // Quét mượt từ trên-sau chém xuống trước
        g.rotation.z = 0.92 - e * 1.48;
        const alpha = t < 0.22 ? t / 0.22 : Math.pow(1 - (t - 0.22) / 0.78, 1.4);
        outerMat.opacity = Math.max(0, alpha * 0.92);
        coreMat.opacity = Math.max(0, alpha * 0.98);
      },
    });
  }

  /** Vòng sóng ánh sáng xanh lam-trắng & vòng ma pháp mặt đất của Pháp sư */
  private addMageDome(x: number, isCrit: boolean): void {
    const g = new THREE.Group();
    g.position.set(x, 0.08, 0.28);

    const archMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Vòm năng lượng bán nguyệt thuôn mượt 2 bên chân
    const archGeo = createCrescentSlashGeo(1.35, 1.92, Math.PI * 1.06, 40, 0xffffff, 0x38bdf8);
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.rotation.z = Math.PI / 2; // Quay vòm hướng lên trời
    arch.position.y = 0.22;

    const groundWave = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.12, 32), waveMat);
    groundWave.rotation.x = -Math.PI / 2;
    groundWave.position.y = 0.04;

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.06;

    g.add(arch, groundWave, innerRing);
    this.group.add(g);

    const maxScale = isCrit ? 1.24 : 1.08;
    this.slashes.push({
      group: g,
      life: 0,
      maxLife: 0.46,
      update(t) {
        const e = easeOutQuart(t);
        const s = 0.42 + e * 0.72 * maxScale;
        arch.scale.setScalar(s);
        groundWave.scale.setScalar(0.35 + e * 1.48 * maxScale);
        innerRing.scale.setScalar(0.25 + e * 1.15 * maxScale);
        innerRing.rotation.z = t * 2.4;

        const fade = t < 0.3 ? 1 : Math.pow(1 - (t - 0.3) / 0.7, 1.5);
        archMat.opacity = Math.max(0, fade * 0.9);
        waveMat.opacity = Math.max(0, fade * 0.82);
        innerRingMat.opacity = Math.max(0, fade * 0.92);
      },
    });
  }

  /** Vụ nổ cầu lửa hoạt hình 3D (trắng nóng -> vàng -> cam -> đỏ, bung nhanh rồi thu nhỏ tan biến) */
  private spawnMageExplosion(x: number, y: number, isCrit: boolean): void {
    const fireColors = [0xffffff, 0xfef08a, 0xf59e0b, 0x60a5fa, 0x38bdf8];
    const count = isCrit ? 16 : 12;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: pick(fireColors),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.fireGeo, mat);
      mesh.position.set(x + rand(-0.28, 0.28), y + rand(-0.22, 0.28), rand(-0.15, 0.45));
      this.group.add(mesh);
      const ang = rand(0, Math.PI * 2);
      const spd = rand(1.1, 3.0);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 + rand(0.6, 1.6),
        vz: rand(-0.5, 0.75),
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        maxLife: rand(0.28, 0.48),
        gravity: -0.4,
        drag: 0.89,
        baseScale: rand(0.85, 1.65),
        scaleMode: "pop-shrink",
        kind: "combat",
      });
    }
  }

  /** Nhát bổ rìu lửa 3D quét mạnh từ đỉnh đầu xuống mặt đất + sóng chấn động tròn */
  private addAxeCleave(x: number, dir: 1 | -1, isCrit: boolean): void {
    const g = new THREE.Group();
    g.position.set(x, 0.95, 0.36);

    const arcMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const waveMat = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xfef08a : 0xfb923c,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const arcGeo = createCrescentSlashGeo(
      0.92,
      1.62,
      Math.PI * 0.96,
      32,
      0xfef08a,
      isCrit ? 0xf97316 : 0xea580c,
    );
    const arc = new THREE.Mesh(arcGeo, arcMat);
    if (dir < 0) arc.scale.x = -1;

    const wave = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.88, 30), waveMat);
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = -0.89;

    g.add(arc, wave);
    this.group.add(g);

    const maxScale = isCrit ? 1.18 : 1.05;
    this.slashes.push({
      group: g,
      life: 0,
      maxLife: 0.42,
      update(t) {
        const e = easeOutCubic(t);
        const s = 0.62 + e * 0.46 * maxScale;
        arc.scale.set(dir * s, s, s);
        arc.rotation.z = dir * (1.05 - e * 1.65);

        wave.scale.setScalar(0.35 + easeOutQuart(t) * 1.55 * maxScale);

        const fade = t < 0.2 ? 1 : Math.pow(1 - (t - 0.2) / 0.8, 1.45);
        arcMat.opacity = Math.max(0, fade * 0.96);
        waveMat.opacity = Math.max(0, (1 - t) * 0.82);
      },
    });
  }

  /** Song trảm X sắc lẹm lệch nhịp 70ms của Sát thủ (đầu nhọn thuôn mảnh) */
  private addAssassinCross(x: number, dir: 1 | -1, isCrit: boolean): void {
    const g = new THREE.Group();
    g.position.set(x, 0.96, 0.5);

    const m1 = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m1Core = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m2 = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xfef08a : 0xfacc15,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const blade1 = new THREE.Mesh(createTaperedBladeGeo(2.55, 0.32), m1);
    const blade1Core = new THREE.Mesh(createTaperedBladeGeo(2.35, 0.13), m1Core);
    blade1.rotation.z = dir * 0.62;
    blade1Core.rotation.z = dir * 0.62;
    blade1Core.position.z = 0.02;

    const blade2 = new THREE.Mesh(createTaperedBladeGeo(2.55, 0.3), m2);
    blade2.rotation.z = -dir * 0.56;
    blade2.position.z = 0.04;
    blade2.visible = false;

    g.add(blade1, blade1Core, blade2);
    this.group.add(g);

    this.slashes.push({
      group: g,
      life: 0,
      maxLife: 0.36,
      update(t) {
        const e1 = easeOutQuart(Math.min(1, t / 0.78));
        const thick1 = Math.max(0.05, 1.05 - t * 1.15);
        blade1.scale.set(0.35 + e1 * 0.95, thick1, 1);
        blade1Core.scale.set(0.35 + e1 * 0.95, thick1 * 0.85, 1);
        const fade1 = Math.max(0, 1 - Math.pow(t, 1.35));
        m1.opacity = fade1 * 0.95;
        m1Core.opacity = fade1 * 0.98;

        // Nhát thứ 2 chém nối nhịp ngay sau 18% thời gian
        if (t >= 0.16) {
          blade2.visible = true;
          const t2 = Math.min(1, (t - 0.16) / 0.84);
          const e2 = easeOutQuart(t2);
          blade2.scale.set(0.3 + e2 * 1.0, Math.max(0.05, 1.05 - t2 * 1.1), 1);
          m2.opacity = Math.max(0, (1 - Math.pow(t2, 1.4)) * 0.96);
        }
      },
    });
  }

  /** Tia lửa thuôn nhọn xoay theo hướng bay (thay cho khối vuông cứng) */
  private spawnSparkStreaks(
    x: number,
    y: number,
    colors: number[],
    count: number,
    dir: 1 | -1,
  ): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: pick(colors),
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.streakGeo, mat);
      mesh.position.set(x + rand(-0.22, 0.22), y + rand(-0.22, 0.22), rand(0.25, 0.65));
      this.group.add(mesh);

      const ang = rand(-Math.PI * 0.75, Math.PI * 0.75) + (dir < 0 ? Math.PI : 0);
      const spd = rand(3.2, 6.8);
      const vx = Math.cos(ang) * spd;
      const vy = Math.sin(ang) * spd + rand(0.4, 1.6);
      mesh.rotation.z = Math.atan2(vy, vx);

      this.particles.push({
        mesh,
        vx,
        vy,
        vz: rand(-0.8, 1.2),
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        maxLife: rand(0.22, 0.38),
        gravity: 7.5,
        drag: 0.91,
        baseScale: rand(0.55, 1.15),
        scaleMode: "streak",
        alignToVelocity: true,
        kind: "combat",
      });
    }
  }

  /** Bụi cát nhỏ gọn sát mặt đất (y = 0.06..0.18), tan biến nhanh không che nhân vật */
  private spawnGroundDust(x: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfaf6ee : 0xe5d8b8,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.dustGeo, mat);
      mesh.position.set(x + rand(-0.55, 0.55), rand(0.06, 0.16), rand(-0.25, 0.3));
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: rand(-1.9, 1.9),
        vy: rand(0.45, 1.25),
        vz: rand(-0.45, 0.45),
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        maxLife: rand(0.28, 0.44),
        gravity: 0.35,
        drag: 0.88,
        baseScale: rand(0.65, 1.15),
        scaleMode: "puff-fade",
        kind: "combat",
      });
    }
  }

  private spawnAxeDebris(x: number): void {
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x7e7a75 : 0x57534e,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.rockGeo, mat);
      mesh.position.set(x + rand(-0.42, 0.42), 0.12, rand(-0.25, 0.25));
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: rand(-3.2, 3.2),
        vy: rand(2.6, 5.2),
        vz: rand(-1.2, 1.6),
        rx: rand(-10, 10),
        ry: rand(-10, 10),
        rz: rand(-10, 10),
        life: 0,
        maxLife: rand(0.42, 0.68),
        gravity: 14.5,
        drag: 0.97,
        baseScale: rand(0.65, 1.15),
        scaleMode: "pop-shrink",
        kind: "combat",
      });
    }
  }

  private spawnAmbient(anywhere: boolean): void {
    const colors = AMBIENT_HEX[this.level];
    const rises = this.level === "B1" || this.level === "B2";
    const mat = new THREE.MeshBasicMaterial({
      color: pick(colors),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.level === "A1" ? this.petalGeo : this.dustGeo, mat);
    mesh.position.set(
      anywhere ? rand(-8.5, 8.5) : rand(-9.5, 7.5),
      anywhere ? rand(0.8, 5.8) : rises ? rand(0.4, 2.2) : rand(4.5, 6.8),
      rand(-4.5, 2.5),
    );
    this.group.add(mesh);
    this.particles.push({
      mesh,
      vx: rises ? rand(-0.25, 0.3) : rand(0.45, 1.05),
      vy: rises ? rand(0.35, 0.8) : rand(-0.65, -0.25),
      vz: rand(-0.12, 0.12),
      rx: rand(-2, 2),
      ry: rand(-2, 2),
      rz: rand(-2, 2),
      life: anywhere ? rand(0, 3.5) : 0,
      maxLife: rand(5.5, 9.0),
      gravity: 0,
      drag: 1,
      baseScale: this.level === "A1" ? rand(0.85, 1.35) : rand(0.32, 0.55),
      scaleMode: "steady",
      swayPhase: rand(0, Math.PI * 2),
      kind: "ambient",
    });
  }

  spawnConfettiBurst(count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: pick(CONFETTI_HEX),
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      mesh.position.set(rand(-5.5, 5.5), rand(4.6, 6.8), rand(-1.5, 2.5));
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: rand(-1.1, 1.1),
        vy: rand(-2.2, -0.9),
        vz: rand(-0.5, 0.5),
        rx: rand(-7, 7),
        ry: rand(-7, 7),
        rz: rand(-7, 7),
        life: 0,
        maxLife: rand(2.2, 3.6),
        gravity: 1.4,
        drag: 0.985,
        baseScale: rand(0.85, 1.35),
        scaleMode: "steady",
        swayPhase: rand(0, Math.PI * 2),
        kind: "confetti",
      });
    }
  }

  update(dt: number, celebrate: boolean): void {
    if (dt <= 0) return;

    this.ambientTimer += dt;
    if (this.ambientTimer > 0.48) {
      this.ambientTimer = 0;
      const ambCount = this.particles.filter((p) => p.kind === "ambient").length;
      if (ambCount < 16) this.spawnAmbient(false);
    }

    if (celebrate) {
      this.confettiTimer += dt;
      if (this.confettiTimer > 0.25) {
        this.confettiTimer = 0;
        this.spawnConfettiBurst(5);
      }
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life += dt;
      const t = Math.min(1, s.life / s.maxLife);
      s.update(t);
      if (s.life >= s.maxLife) {
        this.group.remove(s.group);
        disposeObjectGroup(s.group);
        this.slashes.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy = p.vy * damp - p.gravity * dt;
      p.vz *= damp;

      const sway = p.swayPhase !== undefined ? Math.sin(p.swayPhase + p.life * 2.6) * 0.45 * dt : 0;
      p.mesh.position.x += p.vx * dt + sway;
      p.mesh.position.y = Math.max(0.03, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;

      if (p.alignToVelocity) {
        p.mesh.rotation.z = Math.atan2(p.vy, p.vx);
      } else {
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
      }

      if (p.scaleMode === "pop-shrink") {
        const pop = t < 0.18 ? 0.4 + (t / 0.18) * 0.85 : 1.25 * (1 - (t - 0.18) / 0.82);
        p.mesh.scale.setScalar(Math.max(0.04, p.baseScale * pop));
      } else if (p.scaleMode === "puff-fade") {
        // Phồng nhẹ lúc đầu rồi thu nhỏ dần và tan biến sạch
        const curve = t < 0.28 ? 0.65 + (t / 0.28) * 0.55 : 1.2 * (1 - (t - 0.28) / 0.72 * 0.65);
        p.mesh.scale.setScalar(Math.max(0.06, p.baseScale * curve));
      } else if (p.scaleMode === "streak") {
        p.mesh.scale.set(
          Math.max(0.1, p.baseScale * (1.25 - t * 0.7)),
          Math.max(0.08, p.baseScale * (1 - t * 0.8)),
          1,
        );
      } else {
        p.mesh.scale.setScalar(Math.max(0.05, p.baseScale));
      }

      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      if (p.kind === "ambient") {
        mat.opacity = t < 0.15 ? (t / 0.15) * 0.85 : t > 0.8 ? ((1 - t) / 0.2) * 0.85 : 0.85;
      } else if (p.kind === "confetti") {
        mat.opacity = t > 0.82 ? (1 - t) / 0.18 : 0.96;
      } else if (p.scaleMode === "puff-fade") {
        mat.opacity = Math.max(0, (1 - t) * (1 - t) * 0.72);
      } else {
        mat.opacity = Math.max(0, 1 - t * t);
      }
    }
  }

  dispose(): void {
    for (const s of this.slashes) {
      this.group.remove(s.group);
      disposeObjectGroup(s.group);
    }
    this.slashes = [];
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
    this.dustGeo.dispose();
    this.fireGeo.dispose();
    this.streakGeo.dispose();
    this.rockGeo.dispose();
    this.petalGeo.dispose();
    this.confettiGeo.dispose();
  }
}
