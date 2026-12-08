import * as THREE from "three";
import type { CefrLevel } from "@/types/content";
import { addToonMesh, type ToonContext } from "./toon-materials";

export interface BuiltMap3D {
  group: THREE.Group;
  skyTop: number;
  skyBottom: number;
  ambientHex: number;
  sunHex: number;
  /** Callback cập nhật toàn bộ hoạt ảnh 3D môi trường 60fps */
  update: (elapsed: number) => void;
}

function makeGroundPolygon(pts: Array<[number, number]>, height = 0.01): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, height, 0);
  return geo;
}

function makeSkyBackdrop(colors: string[]): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    colors.forEach((c, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(68, 30),
    new THREE.MeshBasicMaterial({ map: tex, depthWrite: false }),
  );
  mesh.position.set(0, 7.5, -24);
  return mesh;
}

/** Mây khối 3D cel-shaded trôi chậm trên bầu trời tạo chiều sâu thị sai rõ rệt. */
function addCloud3D(
  parent: THREE.Group,
  tc: ToonContext,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color = 0xffffff,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const mat = tc.toon(color);
  for (const [cx, cy, cz, r] of [
    [0, 0.1, 0, 0.72],
    [-0.62, -0.08, 0.08, 0.54],
    [0.64, -0.05, -0.06, 0.58],
    [0.18, 0.35, 0.05, 0.48],
  ] as Array<[number, number, number, number]>) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    puff.position.set(cx, cy, cz);
    puff.scale.set(1.25, 0.82, 0.85);
    g.add(puff);
  }
  parent.add(g);
  return g;
}

/** Chim 3D đập cánh chao lượn trên bầu trời. */
interface Bird3D {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  radius: number;
  speed: number;
  baseY: number;
  centerZ: number;
  phase: number;
}

function addCirclingBird3D(
  parent: THREE.Group,
  tc: ToonContext,
  radius: number,
  baseY: number,
  centerZ: number,
  speed: number,
  phase: number,
  color = 0xf8fafc,
): Bird3D {
  const root = new THREE.Group();
  const mat = tc.toon(color, { side: THREE.DoubleSide });
  const wingGeo = new THREE.BoxGeometry(0.32, 0.03, 0.12);
  const leftWing = new THREE.Mesh(wingGeo, mat);
  leftWing.position.x = -0.15;
  const rightWing = new THREE.Mesh(wingGeo, mat);
  rightWing.position.x = 0.15;
  root.add(leftWing, rightWing);
  parent.add(root);
  return { root, leftWing, rightWing, radius, speed, baseY, centerZ, phase };
}

function updateBirds(birds: Bird3D[], elapsed: number): void {
  for (const b of birds) {
    const ang = elapsed * b.speed + b.phase;
    b.root.position.set(
      Math.cos(ang) * b.radius,
      b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.25,
      b.centerZ + Math.sin(ang) * 2.2,
    );
    b.root.rotation.y = -ang;
    const flap = Math.sin(elapsed * 9.5 + b.phase) * 0.55;
    b.leftWing.rotation.z = flap;
    b.rightWing.rotation.z = -flap;
  }
}

function addBoulder3D(
  parent: THREE.Group,
  tc: ToonContext,
  x: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rotY = 0,
  color = 0x8d877e,
): void {
  addToonMesh(parent, new THREE.DodecahedronGeometry(0.62, 0), tc.toon(color), tc, {
    position: [x, sy * 0.34, z],
    rotation: [0.15, rotY, 0.1],
    scale: [sx, sy, sz],
    outline: 1.07,
  });
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(sx, sz) * 0.58, 16),
    new THREE.MeshBasicMaterial({ color: 0x163a25, transparent: true, opacity: 0.25, depthWrite: false }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(x + 0.1, 0.015, z + 0.08);
  parent.add(sh);
}

function addToonTree3D(
  parent: THREE.Group,
  tc: ToonContext,
  x: number,
  z: number,
  height: number,
  scale: number,
  palette: { dark: number; mid: number; light: number },
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  addToonMesh(tree, new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, height, 8), tc.toon(0x523c2e), tc, {
    position: [0, height / 2, 0],
    outline: 1.09,
  });
  addToonMesh(tree, new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, height * 0.42, 7), tc.toon(0x523c2e), tc, {
    position: [-0.36 * scale, height * 0.78, 0],
    rotation: [0, 0, 0.62],
    outline: 1.1,
  });
  addToonMesh(tree, new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, height * 0.4, 7), tc.toon(0x523c2e), tc, {
    position: [0.36 * scale, height * 0.74, 0.08],
    rotation: [0, 0, -0.58],
    outline: 1.1,
  });

  const canopy = new THREE.Group();
  canopy.position.set(0, height * 0.96, 0);
  const blobs: Array<[number, number, number, number, number]> = [
    [0, 0.35, 0, 1.05, palette.mid],
    [-0.78, -0.05, 0.15, 0.78, palette.dark],
    [0.8, 0.02, -0.1, 0.82, palette.mid],
    [-0.36, 0.78, 0.2, 0.72, palette.light],
    [0.35, 0.68, 0.18, 0.68, palette.light],
    [0.05, -0.25, 0.42, 0.66, palette.dark],
  ];
  for (const [bx, by, bz, r, col] of blobs) {
    addToonMesh(canopy, new THREE.IcosahedronGeometry(r * scale, 1), tc.toon(col), tc, {
      position: [bx * scale, by * scale, bz * scale],
      outline: 1.06,
    });
  }
  tree.add(canopy);
  parent.add(tree);
  return canopy;
}

function addBush3D(parent: THREE.Group, tc: ToonContext, x: number, z: number, scale = 1, dark = false): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const c1 = dark ? 0x26543c : 0x3b7653;
  const c2 = dark ? 0x376c4e : 0x569269;
  addToonMesh(g, new THREE.IcosahedronGeometry(0.55 * scale, 1), tc.toon(c1), tc, {
    position: [0, 0.32 * scale, 0],
    scale: [1.3, 0.85, 1],
    outline: 1.07,
  });
  addToonMesh(g, new THREE.IcosahedronGeometry(0.42 * scale, 1), tc.toon(c2), tc, {
    position: [-0.36 * scale, 0.28 * scale, 0.14 * scale],
    outline: 1.08,
  });
  addToonMesh(g, new THREE.IcosahedronGeometry(0.38 * scale, 1), tc.toon(c2), tc, {
    position: [0.38 * scale, 0.25 * scale, 0.1 * scale],
    outline: 1.08,
  });
  parent.add(g);
}

/** Đèn đường sắt rèn cổ điển kiểu Anh Quốc có hào quang đèn nhấp nháy ấm. */
function addVictorianLamp3D(parent: THREE.Group, tc: ToonContext, x: number, z: number, scale = 1): THREE.Mesh {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const iron = tc.toon(0x27292e);
  addToonMesh(g, new THREE.CylinderGeometry(0.14, 0.22, 0.36, 8), iron, tc, { position: [0, 0.18, 0], outline: 1.08 });
  addToonMesh(g, new THREE.CylinderGeometry(0.055, 0.085, 1.55, 8), iron, tc, { position: [0, 1.12, 0], outline: 1.1 });
  addToonMesh(g, new THREE.BoxGeometry(0.36, 0.08, 0.36), iron, tc, { position: [0, 1.9, 0], outline: 1.08 });
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 0.34, 6),
    tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.88 }),
  );
  glass.position.set(0, 2.1, 0);
  g.add(glass);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.set(0, 2.1, 0);
  g.add(halo);
  addToonMesh(g, new THREE.ConeGeometry(0.24, 0.24, 6), iron, tc, { position: [0, 2.38, 0], outline: 1.08 });
  parent.add(g);
  return halo;
}

function addOakBarrel3D(parent: THREE.Group, tc: ToonContext, x: number, z: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addToonMesh(g, new THREE.CylinderGeometry(0.27, 0.27, 0.64, 12), tc.toon(0x8b5a2b), tc, {
    position: [0, 0.32, 0],
    outline: 1.08,
  });
  for (const hy of [0.16, 0.48]) {
    addToonMesh(g, new THREE.CylinderGeometry(0.285, 0.285, 0.055, 12), tc.toon(0x3f3f46), tc, {
      position: [0, hy, 0],
      outline: false,
    });
  }
  parent.add(g);
}

function addRoyalBanner3D(
  parent: THREE.Group,
  tc: ToonContext,
  x: number,
  y: number,
  z: number,
  color = 0xb91c1c,
): THREE.Mesh {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addToonMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), tc.toon(0xf59e0b), tc, {
    rotation: [0, 0, Math.PI / 2],
    outline: 1.1,
  });
  const cloth = addToonMesh(g, new THREE.BoxGeometry(0.56, 1.15, 0.05), tc.toon(color), tc, {
    position: [0, -0.6, 0],
    outline: 1.06,
  });
  addToonMesh(g, new THREE.BoxGeometry(0.14, 0.36, 0.065), tc.toon(0xfacc15), tc, {
    position: [0, -0.52, 0],
    outline: false,
  });
  addToonMesh(g, new THREE.BoxGeometry(0.32, 0.12, 0.065), tc.toon(0xfacc15), tc, {
    position: [0, -0.48, 0],
    outline: false,
  });
  parent.add(g);
  return cloth;
}

function addGrassTuft3D(parent: THREE.Group, tc: ToonContext, x: number, z: number, color = 0x1e5635): void {
  const mat = tc.toon(color, { side: THREE.DoubleSide });
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (const [bx, h, rz] of [
    [-0.1, 0.24, 0.32],
    [0, 0.3, 0.04],
    [0.11, 0.22, -0.34],
  ] as Array<[number, number, number]>) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.036, h, 3), mat);
    m.position.set(bx, h * 0.45, 0);
    m.rotation.z = rz;
    g.add(m);
  }
  parent.add(g);
}

// ============================================================================
// A1: LÀNG CỔ COTSWOLDS 3D ĐỘNG (Cối xay gió quay + Khói ống khói + Mây & Chim 3D)
// ============================================================================
function buildCotswolds3D(tc: ToonContext): BuiltMap3D {
  const group = new THREE.Group();
  group.add(makeSkyBackdrop(["#67C3E0", "#9FE0EE", "#E6F7EE"]));

  // Mây 3D trôi & chim bay vòng
  const clouds = [
    { mesh: addCloud3D(group, tc, -8, 6.2, -14, 1.15), speed: 0.28, baseX: -8 },
    { mesh: addCloud3D(group, tc, 1.5, 6.9, -16, 1.35), speed: 0.22, baseX: 1.5 },
    { mesh: addCloud3D(group, tc, 9.2, 5.8, -13, 0.95), speed: 0.34, baseX: 9.2 },
  ];
  const birds = [
    addCirclingBird3D(group, tc, 5.8, 5.6, -7.5, 0.48, 0),
    addCirclingBird3D(group, tc, 4.9, 5.9, -8.5, 0.54, 2.2),
  ];

  // Đồi xanh đồng quê Anh Quốc
  const hill1 = new THREE.Mesh(new THREE.SphereGeometry(10.5, 28, 18), tc.toon(0x4b9b68));
  hill1.scale.set(1.45, 0.62, 0.48);
  hill1.position.set(-3.5, 0.2, -16.5);
  const hill2 = new THREE.Mesh(new THREE.SphereGeometry(9.0, 26, 16), tc.toon(0x3a8456));
  hill2.scale.set(1.4, 0.58, 0.46);
  hill2.position.set(5.5, 0.1, -15.5);
  group.add(hill1, hill2);

  // Thảm cỏ + suối chảy
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), tc.toon(0x479658));
  grass.rotation.x = -Math.PI / 2;
  group.add(grass);

  const bankMesh = new THREE.Mesh(
    makeGroundPolygon(
      [
        [-20, -2.05], [-6, -2.18], [0, -1.98], [6, -2.18], [20, -2.05],
        [20, -3.05], [6, -3.16], [0, -2.92], [-6, -3.15], [-20, -3.0],
      ],
      0.012,
    ),
    tc.toon(0xdccaa1),
  );
  const streamMesh = new THREE.Mesh(
    makeGroundPolygon(
      [
        [-20, -2.2], [-6, -2.32], [0, -2.14], [6, -2.34], [20, -2.2],
        [20, -2.84], [6, -2.96], [0, -2.74], [-6, -2.92], [-20, -2.82],
      ],
      0.016,
    ),
    new THREE.MeshBasicMaterial({ color: 0x3b9ac4 }),
  );
  group.add(bankMesh, streamMesh);

  const glints: THREE.Mesh[] = [];
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.075), glintMat);
    g.rotation.x = -Math.PI / 2;
    g.position.set(-10 + i * 2.5, 0.022, -2.52 + Math.sin(i) * 0.14);
    group.add(g);
    glints.push(g);
  }

  // Sân làng đá cuội cát vàng
  const clearingPts: Array<[number, number]> = [
    [-4.1, -1.75], [4.1, -1.75], [5.1, -0.9], [4.6, 0.18], [3.3, 0.65],
    [3.8, 1.45], [2.2, 2.05], [-2.2, 2.05], [-3.8, 1.45], [-3.3, 0.65],
    [-4.6, 0.18], [-5.1, -0.9],
  ];
  const sandBorder = new THREE.Mesh(makeGroundPolygon(clearingPts, 0.014), tc.toon(0xa6987e));
  sandBorder.scale.set(1.03, 1, 1.03);
  const sandFill = new THREE.Mesh(makeGroundPolygon(clearingPts, 0.017), tc.toon(0xe6dab8));
  group.add(sandBorder, sandFill);

  // === CỔNG VÒM TU VIỆN ĐÁ GOTHIC CHÂU ÂU ===
  const abbey = new THREE.Group();
  abbey.position.set(0, 0, -4.5);
  const honeyStone = tc.toon(0xc8b594);
  const stoneShadow = tc.toon(0x9e8c6e);
  const roofSlate = tc.toon(0x475569);

  addToonMesh(abbey, new THREE.BoxGeometry(5.6, 0.24, 1.7), stoneShadow, tc, { position: [0, 0.12, 0.1], outline: 1.03 });
  addToonMesh(abbey, new THREE.BoxGeometry(1.1, 3.6, 0.9), honeyStone, tc, { position: [-1.55, 1.92, 0], outline: 1.04 });
  addToonMesh(abbey, new THREE.BoxGeometry(1.1, 3.6, 0.9), honeyStone, tc, { position: [1.55, 1.92, 0], outline: 1.04 });
  addToonMesh(abbey, new THREE.BoxGeometry(1.3, 0.26, 1.08), stoneShadow, tc, { position: [-1.55, 3.78, 0], outline: 1.04 });
  addToonMesh(abbey, new THREE.BoxGeometry(1.3, 0.26, 1.08), stoneShadow, tc, { position: [1.55, 3.78, 0], outline: 1.04 });
  addToonMesh(abbey, new THREE.BoxGeometry(2.6, 0.64, 0.88), honeyStone, tc, { position: [0, 3.32, 0], outline: 1.04 });
  addToonMesh(abbey, new THREE.ConeGeometry(2.65, 1.35, 4), roofSlate, tc, {
    position: [0, 4.35, 0],
    rotation: [0, Math.PI / 4, 0],
    scale: [1.15, 1, 0.45],
    outline: 1.04,
  });
  addToonMesh(abbey, new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), tc.toon(0xfde68a, { emissive: 0xf59e0b, emissiveIntensity: 0.45 }), tc, {
    position: [0, 3.35, 0.44],
    rotation: [Math.PI / 2, 0, 0],
    outline: 1.08,
  });
  group.add(abbey);

  // === CỐI XAY GIÓ CHÂU ÂU 3D QUAY ĐỀU BÊN TRÁI (x = -5.4, z = -6.2) ===
  const windmill = new THREE.Group();
  windmill.position.set(-5.3, 0, -6.4);
  windmill.rotation.y = 0.28;
  addToonMesh(windmill, new THREE.CylinderGeometry(0.68, 1.08, 3.5, 12), tc.toon(0xe6dcc8), tc, { position: [0, 1.75, 0], outline: 1.04 });
  addToonMesh(windmill, new THREE.ConeGeometry(0.92, 1.05, 12), tc.toon(0x9a3412), tc, { position: [0, 4.0, 0], outline: 1.05 });
  const sails = new THREE.Group();
  sails.position.set(0, 3.35, 0.78);
  const woodMat = tc.toon(0x6b3f23);
  const sailCloth = tc.toon(0xfaf6ee);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    addToonMesh(blade, new THREE.BoxGeometry(0.11, 2.05, 0.08), woodMat, tc, { position: [0, 1.02, 0], outline: 1.08 });
    addToonMesh(blade, new THREE.BoxGeometry(0.42, 1.48, 0.04), sailCloth, tc, { position: [0.22, 1.15, 0.02], outline: 1.06 });
    sails.add(blade);
  }
  addToonMesh(sails, new THREE.SphereGeometry(0.18, 10, 10), woodMat, tc, { outline: 1.1 });
  windmill.add(sails);
  group.add(windmill);

  // === NHÀ ĐÁ COTSWOLDS + KHÓI ỐNG KHÓI 3D BAY LÊN BÊN PHẢI ===
  const cottage = new THREE.Group();
  cottage.position.set(4.85, 0, -4.3);
  cottage.rotation.y = -0.22;
  addToonMesh(cottage, new THREE.BoxGeometry(2.7, 2.1, 2.0), honeyStone, tc, { position: [0, 1.05, 0], outline: 1.04 });
  addToonMesh(cottage, new THREE.ConeGeometry(2.2, 1.45, 4), roofSlate, tc, {
    position: [0, 2.8, 0],
    rotation: [0, Math.PI / 4, 0],
    scale: [1.08, 1, 0.88],
    outline: 1.04,
  });
  addToonMesh(cottage, new THREE.BoxGeometry(0.42, 1.1, 0.42), tc.toon(0x9a3412), tc, { position: [0.68, 3.1, -0.2], outline: 1.07 });
  addToonMesh(cottage, new THREE.BoxGeometry(0.56, 1.05, 0.1), tc.toon(0x5c3419), tc, { position: [-0.55, 0.55, 1.0], outline: 1.08 });
  addToonMesh(cottage, new THREE.BoxGeometry(0.54, 0.54, 0.1), tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.55 }), tc, { position: [0.58, 1.25, 1.0], outline: 1.08 });
  group.add(cottage);

  // Cụm khói trắng 3D bay lên từ ống khói nhà Cotswolds
  const smokePuffs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, depthWrite: false });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat);
    group.add(puff);
    smokePuffs.push({ mesh: puff, phase: i * 0.25 });
  }

  const lampHalo = addVictorianLamp3D(group, tc, -3.35, -3.1, 0.92);
  addOakBarrel3D(group, tc, 3.55, -3.15);
  addOakBarrel3D(group, tc, 4.18, -3.22);

  const oakPal = { dark: 0x26543a, mid: 0x3f7c4f, light: 0x62a467 };
  const autumnGold = { dark: 0xb45309, mid: 0xd97706, light: 0xf59e0b };
  const autumnRed = { dark: 0x881d1d, mid: 0xb93126, light: 0xdf583c };

  const canopies: Array<{ mesh: THREE.Group; phase: number }> = [
    { mesh: addToonTree3D(group, tc, -8.6, -4.0, 3.5, 1.12, autumnRed), phase: 0.2 },
    { mesh: addToonTree3D(group, tc, -3.9, -5.2, 3.6, 1.02, autumnGold), phase: 2.0 },
    { mesh: addToonTree3D(group, tc, 6.8, -4.2, 3.9, 1.15, oakPal), phase: 0.7 },
    { mesh: addToonTree3D(group, tc, 8.6, -4.6, 3.6, 1.1, autumnRed), phase: 1.8 },
  ];

  addBush3D(group, tc, -7.0, -2.9, 1.05, true);
  addBush3D(group, tc, -4.5, -2.95, 0.85, false);
  addBush3D(group, tc, 6.4, -2.95, 1.0, false);

  addBoulder3D(group, tc, -6.4, 0.65, 1.35, 0.65, 0.9, 0.4);
  addBoulder3D(group, tc, -3.7, -1.2, 0.7, 0.38, 0.52, -0.3);
  addBoulder3D(group, tc, 4.3, -1.15, 1.15, 0.55, 0.78, 0.25);
  addBoulder3D(group, tc, 6.7, 0.8, 1.1, 0.52, 0.72, -0.5);

  for (const [gx, gz] of [[-5.0, 1.8], [-3.0, 2.5], [3.5, 2.4], [5.3, 3.0]] as Array<[number, number]>) {
    addGrassTuft3D(group, tc, gx, gz);
  }

  return {
    group,
    skyTop: 0x67c3e0,
    skyBottom: 0xe6f7ee,
    ambientHex: 0xf7fbf8,
    sunHex: 0xfff8e7,
    update(elapsed: number) {
      // Cánh quạt cối xay gió quay đều mượt mà
      sails.rotation.z = -elapsed * 0.95;
      // Khói bay lên & tan nhẹ từ ống khói nhà đá
      for (const sp of smokePuffs) {
        const u = (elapsed * 0.35 + sp.phase) % 1;
        sp.mesh.position.set(5.48 + u * 0.85 + Math.sin(elapsed * 2 + sp.phase * 6) * 0.1, 3.72 + u * 2.1, -4.62);
        sp.mesh.scale.setScalar(0.55 + u * 1.45);
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.58;
      }
      // Mây 3D trôi & chim bay vòng
      for (const c of clouds) {
        c.mesh.position.x = -14 + (((c.baseX + 14 + elapsed * c.speed) % 28) + 28) % 28;
      }
      updateBirds(birds, elapsed);
      // Hào quang đèn Victorian thở nhẹ
      lampHalo.scale.setScalar(0.95 + Math.sin(elapsed * 3.8) * 0.12);
      for (const item of canopies) {
        item.mesh.rotation.z = Math.sin(elapsed * 1.4 + item.phase) * 0.038;
      }
      for (let i = 0; i < glints.length; i++) {
        glints[i].position.x = -11 + (((i * 2.5 + elapsed * 1.2) % 22) + 22) % 22;
      }
    },
  };
}

// ============================================================================
// A2: QUẢNG TRƯỜNG BIG BEN & SÔNG THAMES 3D ĐỘNG (London Eye xoay + Big Ben chạy kim + Thuyền)
// ============================================================================
function buildLondonThames3D(tc: ToonContext): BuiltMap3D {
  const group = new THREE.Group();
  group.add(makeSkyBackdrop(["#3B82C4", "#93C5FD", "#FDE68A"]));

  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.75, 24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  sun.position.set(6.4, 6.6, -22);
  group.add(sun);

  const clouds = [
    { mesh: addCloud3D(group, tc, -7, 6.4, -15, 1.2, 0xfff7ed), speed: 0.25, baseX: -7 },
    { mesh: addCloud3D(group, tc, 4, 6.9, -17, 1.35, 0xfef3c7), speed: 0.2, baseX: 4 },
  ];
  const birds = [
    addCirclingBird3D(group, tc, 6.2, 5.8, -8.0, 0.52, 0.5),
    addCirclingBird3D(group, tc, 5.2, 6.2, -9.0, 0.45, 3.1),
  ];

  // Sông Thames + sóng động
  const thames = new THREE.Mesh(new THREE.PlaneGeometry(54, 18), new THREE.MeshBasicMaterial({ color: 0x1d7099 }));
  thames.rotation.x = -Math.PI / 2;
  thames.position.set(0, -0.05, -10.5);
  group.add(thames);

  const waves: THREE.Mesh[] = [];
  const waveMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 10; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.08), waveMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(-10 + i * 2.3, 0.01, -4.6 - (i % 3) * 1.6);
    group.add(w);
    waves.push(w);
  }

  // Quảng trường đá granite bờ kè sông Thames
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(46, 12), tc.toon(0xd6cfc2));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0, 2.5);
  group.add(plaza);

  const arenaBorder = new THREE.Mesh(
    makeGroundPolygon([[-4.8, -1.9], [4.8, -1.9], [5.4, 2.2], [-5.4, 2.2]], 0.014),
    tc.toon(0x948c7e),
  );
  const arenaFill = new THREE.Mesh(
    makeGroundPolygon([[-4.5, -1.7], [4.5, -1.7], [5.0, 2.0], [-5.0, 2.0]], 0.018),
    tc.toon(0xeae3d2),
  );
  group.add(arenaBorder, arenaFill);

  const stoneMat = tc.toon(0xa8a29e);
  addToonMesh(group, new THREE.BoxGeometry(28, 0.56, 0.42), stoneMat, tc, { position: [0, 0.28, -3.2], outline: 1.03 });
  for (let x = -8; x <= 8; x += 2.6) {
    addToonMesh(group, new THREE.BoxGeometry(0.42, 0.82, 0.56), tc.toon(0x8c857e), tc, { position: [x, 0.41, -3.2], outline: 1.05 });
  }

  // === VÒNG QUAY LONDON EYE 3D XOAY CHẬM BÊN TRÁI BỜ SÔNG ===
  const londonEye = new THREE.Group();
  londonEye.position.set(-6.4, 0, -10.2);
  const legMat = tc.toon(0x94a3b8);
  addToonMesh(londonEye, new THREE.CylinderGeometry(0.1, 0.14, 4.4, 8), legMat, tc, {
    position: [-0.9, 2.0, -0.35],
    rotation: [0, 0, -0.35],
    outline: 1.08,
  });
  addToonMesh(londonEye, new THREE.CylinderGeometry(0.1, 0.14, 4.4, 8), legMat, tc, {
    position: [0.9, 2.0, -0.35],
    rotation: [0, 0, 0.35],
    outline: 1.08,
  });
  const wheel = new THREE.Group();
  wheel.position.set(0, 3.85, 0);
  addToonMesh(wheel, new THREE.TorusGeometry(2.55, 0.08, 8, 36), tc.toon(0xf8fafc), tc, { outline: 1.06 });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.045, 0.045), legMat);
    spoke.rotation.z = ang;
    wheel.add(spoke);
    addToonMesh(wheel, new THREE.SphereGeometry(0.22, 10, 8), tc.toon(0xe0f2fe), tc, {
      position: [Math.cos(ang) * 2.62, Math.sin(ang) * 2.62, 0],
      scale: [1.2, 0.9, 0.9],
      outline: 1.08,
    });
  }
  londonEye.add(wheel);
  group.add(londonEye);

  // === THÁP ĐỒNG HỒ BIG BEN 3D (KIM ĐỒNG HỒ CHUYỂN ĐỘNG!) ===
  const bigBen = new THREE.Group();
  bigBen.position.set(0, 0, -6.2);
  const sandstone = tc.toon(0xd6be8f);
  const sandDark = tc.toon(0xb49866);
  const spireMat = tc.toon(0x334155);
  const goldMat = tc.toon(0xf59e0b);

  addToonMesh(bigBen, new THREE.BoxGeometry(2.05, 4.4, 1.95), sandstone, tc, { position: [0, 2.2, 0], outline: 1.035 });
  addToonMesh(bigBen, new THREE.BoxGeometry(2.25, 0.26, 2.15), sandDark, tc, { position: [0, 4.45, 0], outline: 1.04 });
  addToonMesh(bigBen, new THREE.BoxGeometry(2.2, 1.85, 2.1), sandstone, tc, { position: [0, 5.45, 0], outline: 1.035 });
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    tc.toon(0xfef9c3, { emissive: 0xfde047, emissiveIntensity: 0.72 }),
  );
  clockFace.position.set(0, 5.45, 1.08);
  bigBen.add(clockFace);
  addToonMesh(bigBen, new THREE.TorusGeometry(0.7, 0.06, 8, 24), goldMat, tc, { position: [0, 5.45, 1.08], outline: false });

  // Pivot kim giờ & kim phút quay quanh tâm mặt đồng hồ
  const clockPivot = new THREE.Group();
  clockPivot.position.set(0, 5.45, 1.12);
  const minHandPivot = new THREE.Group();
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.03), tc.toon(0x18181b));
  minHand.position.y = 0.22;
  minHandPivot.add(minHand);
  const hourHandPivot = new THREE.Group();
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.03), tc.toon(0x18181b));
  hourHand.position.y = 0.14;
  hourHandPivot.add(hourHand);
  clockPivot.add(hourHandPivot, minHandPivot);
  bigBen.add(clockPivot);

  addToonMesh(bigBen, new THREE.ConeGeometry(1.55, 2.25, 4), spireMat, tc, {
    position: [0, 7.5, 0],
    rotation: [0, Math.PI / 4, 0],
    outline: 1.04,
  });
  addToonMesh(bigBen, new THREE.ConeGeometry(0.16, 0.85, 6), goldMat, tc, { position: [0, 8.95, 0], outline: 1.08 });
  group.add(bigBen);

  // Bốt điện thoại đỏ London (K6)
  const booth = new THREE.Group();
  booth.position.set(-4.35, 0, -2.55);
  booth.rotation.y = 0.25;
  const redBritish = tc.toon(0xdc2626);
  addToonMesh(booth, new THREE.BoxGeometry(0.95, 2.05, 0.95), redBritish, tc, { position: [0, 1.02, 0], outline: 1.06 });
  addToonMesh(booth, new THREE.CylinderGeometry(0.5, 0.56, 0.24, 12), redBritish, tc, { position: [0, 2.15, 0], outline: 1.06 });
  const glassMat = tc.toon(0xf8fafc, { emissive: 0xfef3c7, emissiveIntensity: 0.35 });
  addToonMesh(booth, new THREE.BoxGeometry(0.64, 1.28, 0.06), glassMat, tc, { position: [0, 1.18, 0.48], outline: false });
  addToonMesh(booth, new THREE.BoxGeometry(0.06, 1.3, 0.08), redBritish, tc, { position: [0, 1.18, 0.49], outline: false });
  addToonMesh(booth, new THREE.BoxGeometry(0.66, 0.06, 0.08), redBritish, tc, { position: [0, 1.18, 0.49], outline: false });
  group.add(booth);

  // Cầu Tháp London (Tower Bridge) bên phải
  const bridge = new THREE.Group();
  bridge.position.set(6.2, 0, -9.2);
  for (const tx of [-1.7, 1.7]) {
    addToonMesh(bridge, new THREE.BoxGeometry(1.05, 3.6, 1.05), sandstone, tc, { position: [tx, 1.8, 0], outline: 1.04 });
    addToonMesh(bridge, new THREE.ConeGeometry(0.82, 1.25, 4), spireMat, tc, {
      position: [tx, 4.2, 0],
      rotation: [0, Math.PI / 4, 0],
      outline: 1.05,
    });
  }
  addToonMesh(bridge, new THREE.BoxGeometry(3.4, 0.28, 0.5), tc.toon(0x38bdf8), tc, { position: [0, 3.2, 0], outline: 1.05 });
  addToonMesh(bridge, new THREE.BoxGeometry(6.8, 0.3, 0.72), tc.toon(0x64748b), tc, { position: [0, 0.9, 0], outline: 1.04 });
  group.add(bridge);

  const lamp1 = addVictorianLamp3D(group, tc, -2.9, -2.85, 0.95);
  const lamp2 = addVictorianLamp3D(group, tc, 3.2, -2.85, 0.95);

  // 2 thuyền du lịch sông Thames chạy ngược chiều nhau
  const boat1 = new THREE.Group();
  boat1.position.set(-5.8, 0.05, -6.2);
  addToonMesh(boat1, new THREE.BoxGeometry(1.5, 0.34, 0.62), tc.toon(0xf8fafc), tc, { position: [0, 0.16, 0], outline: 1.07 });
  addToonMesh(boat1, new THREE.BoxGeometry(0.85, 0.32, 0.5), tc.toon(0x1d4ed8), tc, { position: [0, 0.44, 0], outline: 1.07 });
  const boat2 = new THREE.Group();
  boat2.position.set(5.2, 0.05, -8.0);
  addToonMesh(boat2, new THREE.BoxGeometry(1.3, 0.3, 0.55), tc.toon(0xfef3c7), tc, { position: [0, 0.15, 0], outline: 1.07 });
  addToonMesh(boat2, new THREE.BoxGeometry(0.75, 0.28, 0.45), tc.toon(0xdc2626), tc, { position: [0, 0.4, 0], outline: 1.07 });
  group.add(boat1, boat2);

  return {
    group,
    skyTop: 0x3b82c4,
    skyBottom: 0xfde68a,
    ambientHex: 0xfff8eb,
    sunHex: 0xffe4b5,
    update(elapsed: number) {
      // Vòng quay London Eye xoay mượt + kim Big Ben quay
      wheel.rotation.z = -elapsed * 0.24;
      minHandPivot.rotation.z = -elapsed * 0.35;
      hourHandPivot.rotation.z = -0.8 - elapsed * 0.03;

      boat1.position.x = -8.5 + (((elapsed * 0.55) % 17) + 17) % 17;
      boat1.position.y = 0.05 + Math.sin(elapsed * 2.4) * 0.06;
      boat1.rotation.z = Math.sin(elapsed * 2.1) * 0.04;

      boat2.position.x = 8.5 - (((elapsed * 0.42 + 4) % 17) + 17) % 17;
      boat2.position.y = 0.05 + Math.cos(elapsed * 2.1) * 0.055;
      boat2.rotation.z = -Math.sin(elapsed * 1.9) * 0.035;

      for (const c of clouds) {
        c.mesh.position.x = -14 + (((c.baseX + 14 + elapsed * c.speed) % 28) + 28) % 28;
      }
      updateBirds(birds, elapsed);
      const pulse = 0.94 + Math.sin(elapsed * 3.5) * 0.14;
      lamp1.scale.setScalar(pulse);
      lamp2.scale.setScalar(pulse);
      for (let i = 0; i < waves.length; i++) {
        waves[i].position.x = -11 + (((i * 2.3 + elapsed * 0.9) % 22) + 22) % 22;
      }
    },
  };
}

// ============================================================================
// B1: THƯ VIỆN HOÀNG GIA OXFORD 3D ĐỘNG (Sách ma thuật vỗ cánh bay + Đèn chùm + Cờ bay)
// ============================================================================
function buildOxfordLibrary3D(tc: ToonContext): BuiltMap3D {
  const group = new THREE.Group();
  group.add(makeSkyBackdrop(["#1D2250", "#4A3F7A", "#E29B65"]));

  const clouds = [
    { mesh: addCloud3D(group, tc, -6, 6.6, -15, 1.25, 0xc4b5fd), speed: 0.18, baseX: -6 },
    { mesh: addCloud3D(group, tc, 5.5, 6.2, -16, 1.1, 0xfdba74), speed: 0.24, baseX: 5.5 },
  ];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), tc.toon(0x474159));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const quadBorder = new THREE.Mesh(
    makeGroundPolygon([[-5.2, -2.0], [5.2, -2.0], [5.8, 2.3], [-5.8, 2.3]], 0.014),
    tc.toon(0x8a7d68),
  );
  const quadFill = new THREE.Mesh(
    makeGroundPolygon([[-4.85, -1.78], [4.85, -1.78], [5.4, 2.05], [-5.4, 2.05]], 0.018),
    tc.toon(0xdcd4c4),
  );
  group.add(quadBorder, quadFill);

  // Mái vòm Radcliffe Camera Oxford
  const rotunda = new THREE.Group();
  rotunda.position.set(0, 0, -5.8);
  const creamStone = tc.toon(0xd5c5a6);
  const domeCopper = tc.toon(0x3f6e6b);
  const warmGlass = tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.72 });

  addToonMesh(rotunda, new THREE.CylinderGeometry(2.65, 2.8, 2.9, 18), creamStone, tc, { position: [0, 1.45, 0], outline: 1.03 });
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.42;
    addToonMesh(rotunda, new THREE.BoxGeometry(0.46, 1.15, 0.14), warmGlass, tc, {
      position: [Math.sin(a) * 2.68, 1.65, Math.cos(a) * 2.68],
      rotation: [0, a, 0],
      outline: false,
    });
  }
  addToonMesh(rotunda, new THREE.SphereGeometry(2.55, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeCopper, tc, {
    position: [0, 2.88, 0],
    outline: 1.035,
  });
  addToonMesh(rotunda, new THREE.CylinderGeometry(0.55, 0.62, 0.75, 12), creamStone, tc, { position: [0, 5.55, 0], outline: 1.05 });
  addToonMesh(rotunda, new THREE.ConeGeometry(0.68, 0.75, 12), domeCopper, tc, { position: [0, 6.28, 0], outline: 1.06 });
  group.add(rotunda);

  const stoneWall = tc.toon(0x6b607b);
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 5.3, 0, -4.4);
    wing.rotation.y = -side * 0.24;
    addToonMesh(wing, new THREE.BoxGeometry(4.2, 3.8, 1.1), stoneWall, tc, { position: [0, 1.9, 0], outline: 1.035 });
    for (const wx of [-1.2, 0, 1.2]) {
      addToonMesh(wing, new THREE.BoxGeometry(0.68, 1.65, 0.14), warmGlass, tc, { position: [wx, 2.05, 0.54], outline: false });
    }
    group.add(wing);
  }

  const banners: THREE.Mesh[] = [
    addRoyalBanner3D(group, tc, -3.55, 2.85, -3.55, 0x991b1b),
    addRoyalBanner3D(group, tc, 3.55, 2.85, -3.55, 0x1e3a8a),
  ];

  // 3 quyển sách cổ 3D mở trang vỗ nhẹ bay lượn quanh sân thư viện Oxford!
  const books: Array<{ root: THREE.Group; leftPage: THREE.Mesh; rightPage: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  for (const [bx, by, bz, col, ph] of [
    [-2.7, 2.15, -2.2, 0x991b1b, 0],
    [2.85, 2.25, -2.0, 0x1e3a8a, 2.1],
    [0.0, 2.75, -2.7, 0x166534, 4.0],
  ] as Array<[number, number, number, number, number]>) {
    const root = new THREE.Group();
    root.position.set(bx, by, bz);
    const leftPage = addToonMesh(root, new THREE.BoxGeometry(0.42, 0.045, 0.52), tc.toon(0xfef9e7), tc, { position: [-0.21, 0, 0], outline: 1.08 });
    const rightPage = addToonMesh(root, new THREE.BoxGeometry(0.42, 0.045, 0.52), tc.toon(0xfef9e7), tc, { position: [0.21, 0, 0], outline: 1.08 });
    addToonMesh(root, new THREE.BoxGeometry(0.1, 0.07, 0.55), tc.toon(col), tc, { position: [0, -0.02, 0], outline: 1.08 });
    group.add(root);
    books.push({ root, leftPage, rightPage, baseX: bx, baseY: by, baseZ: bz, phase: ph });
  }

  // 4 đèn chùm đồng châu Âu lơ lửng
  const lanterns: Array<{ g: THREE.Group; halo: THREE.Mesh; baseY: number; phase: number }> = [];
  for (const [lx, ly, lz, ph] of [
    [-4.1, 3.1, -1.6, 0],
    [-1.8, 3.55, -2.3, 1.4],
    [1.8, 3.55, -2.3, 2.8],
    [4.1, 3.1, -1.6, 4.1],
  ] as Array<[number, number, number, number]>) {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    addToonMesh(lg, new THREE.TorusGeometry(0.28, 0.04, 8, 16), tc.toon(0xd97706), tc, {
      rotation: [Math.PI / 2, 0, 0],
      outline: 1.08,
    });
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.95 }),
    );
    flame.position.y = 0.1;
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    halo.position.y = 0.1;
    lg.add(flame, halo);
    group.add(lg);
    lanterns.push({ g: lg, halo, baseY: ly, phase: ph });
  }

  return {
    group,
    skyTop: 0x1d2250,
    skyBottom: 0xe29b65,
    ambientHex: 0xf3e8ff,
    sunHex: 0xffd7a1,
    update(elapsed: number) {
      for (const c of clouds) {
        c.mesh.position.x = -14 + (((c.baseX + 14 + elapsed * c.speed) % 28) + 28) % 28;
      }
      for (const bk of books) {
        bk.root.position.y = bk.baseY + Math.sin(elapsed * 2.2 + bk.phase) * 0.22;
        bk.root.position.x = bk.baseX + Math.cos(elapsed * 1.1 + bk.phase) * 0.28;
        bk.root.rotation.y = Math.sin(elapsed * 1.2 + bk.phase) * 0.35;
        const flap = 0.25 + Math.sin(elapsed * 4.5 + bk.phase) * 0.22;
        bk.leftPage.rotation.z = -flap;
        bk.rightPage.rotation.z = flap;
      }
      for (const l of lanterns) {
        l.g.position.y = l.baseY + Math.sin(elapsed * 2.1 + l.phase) * 0.2;
        l.g.rotation.y = elapsed * 0.75 + l.phase;
        l.halo.scale.setScalar(0.92 + Math.sin(elapsed * 4.2 + l.phase) * 0.18);
      }
      banners.forEach((b, i) => {
        b.rotation.x = Math.sin(elapsed * 2.6 + i) * 0.08;
      });
    },
  };
}

// ============================================================================
// B2: THÀNH CỔ HOÀNG GIA CHÂU ÂU 3D ĐỘNG (Đồng hồ Thiên văn 3 vòng + Cờ tháp phấp phới + Pha lê)
// ============================================================================
function buildEuropeanCitadel3D(tc: ToonContext): BuiltMap3D {
  const group = new THREE.Group();
  group.add(makeSkyBackdrop(["#171840", "#4A2768", "#EA8D59"]));

  const clouds = [
    { mesh: addCloud3D(group, tc, -8.5, 5.8, -14.5, 1.3, 0xddd6fe), speed: 0.2, baseX: -8.5 },
    { mesh: addCloud3D(group, tc, 4.5, 6.5, -16, 1.4, 0xfed7aa), speed: 0.16, baseX: 4.5 },
  ];

  // Dãy núi Alps phủ tuyết
  const alpineRock = tc.toon(0x3b3361);
  const snowCap = tc.toon(0xf1f5f9);
  for (const [mx, h, r] of [
    [-9.5, 6.2, 4.2],
    [-4.2, 5.4, 3.8],
    [4.6, 5.8, 4.0],
    [9.8, 6.5, 4.3],
  ] as Array<[number, number, number]>) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), alpineRock);
    peak.position.set(mx, h / 2 - 0.3, -15.5);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.36, 5), snowCap);
    cap.position.set(mx, h * 0.82 - 0.3, -15.48);
    group.add(peak, cap);
  }

  const summit = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), tc.toon(0x332d54));
  summit.rotation.x = -Math.PI / 2;
  group.add(summit);

  const arenaRing = new THREE.Mesh(new THREE.CircleGeometry(4.9, 36), tc.toon(0xf59e0b));
  arenaRing.rotation.x = -Math.PI / 2;
  arenaRing.position.set(0, 0.012, 0.15);
  const arenaFloor = new THREE.Mesh(new THREE.CircleGeometry(4.62, 36), tc.toon(0xe6dfd5));
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.position.set(0, 0.017, 0.15);
  group.add(arenaRing, arenaFloor);

  // Lâu đài châu Âu với cờ hiệu đỏ bay phấp phới trên đỉnh 4 tháp
  const castle = new THREE.Group();
  castle.position.set(0, 0, -6.4);
  const limestone = tc.toon(0xe7e1d7);
  const royalBlueRoof = tc.toon(0x1e3a8a);
  const goldTrim = tc.toon(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.35 });
  const pennants: THREE.Mesh[] = [];

  addToonMesh(castle, new THREE.BoxGeometry(6.8, 2.9, 1.5), limestone, tc, { position: [0, 1.45, 0], outline: 1.03 });
  addToonMesh(castle, new THREE.BoxGeometry(2.1, 2.2, 1.6), tc.toon(0x1e1b4b), tc, { position: [0, 1.1, 0.06], outline: false });
  for (const [tx, th, tr] of [
    [-3.4, 4.4, 0.72],
    [-1.65, 5.3, 0.62],
    [1.65, 5.3, 0.62],
    [3.4, 4.4, 0.72],
  ] as Array<[number, number, number]>) {
    addToonMesh(castle, new THREE.CylinderGeometry(tr, tr * 1.05, th, 14), limestone, tc, {
      position: [tx, th / 2, 0.1],
      outline: 1.04,
    });
    addToonMesh(castle, new THREE.ConeGeometry(tr * 1.28, 1.9, 14), royalBlueRoof, tc, {
      position: [tx, th + 0.92, 0.1],
      outline: 1.045,
    });
    addToonMesh(castle, new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), goldTrim, tc, { position: [tx, th + 2.15, 0.1], outline: false });
    const flag = addToonMesh(castle, new THREE.BoxGeometry(0.55, 0.24, 0.04), tc.toon(0xdc2626), tc, {
      position: [tx + 0.28, th + 2.38, 0.1],
      outline: 1.08,
    });
    pennants.push(flag);
  }
  group.add(castle);

  // Đồng hồ Thiên văn Châu Âu 3 vòng xoay lồng nhau
  const astrolabe = new THREE.Group();
  astrolabe.position.set(0, 4.35, -5.2);
  const r1 = addToonMesh(astrolabe, new THREE.TorusGeometry(1.78, 0.075, 10, 36), goldTrim, tc, { outline: 1.05 });
  const r2 = addToonMesh(
    astrolabe,
    new THREE.TorusGeometry(1.26, 0.06, 10, 32),
    tc.toon(0x60a5fa, { emissive: 0x38bdf8, emissiveIntensity: 0.6 }),
    tc,
    { rotation: [0.35, 0.5, 0], outline: 1.05 },
  );
  const r3 = addToonMesh(astrolabe, new THREE.TorusGeometry(0.82, 0.048, 8, 28), tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.5 }), tc, {
    rotation: [0.8, 0.2, 0],
    outline: 1.05,
  });
  const sunCore = addToonMesh(astrolabe, new THREE.OctahedronGeometry(0.34, 0), tc.toon(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.82 }), tc, {
    outline: 1.08,
  });
  group.add(astrolabe);

  // 4 cột đá cổ điển châu Âu gắn pha lê bay & quầng sáng
  const crystals: Array<{ mesh: THREE.Mesh; halo: THREE.Mesh; baseY: number; phase: number }> = [];
  for (const [cx, cz, ph] of [
    [-4.8, -2.5, 0],
    [4.8, -2.5, 1.5],
    [-6.1, -0.4, 3.0],
    [6.1, -0.4, 4.5],
  ] as Array<[number, number, number]>) {
    addToonMesh(group, new THREE.CylinderGeometry(0.32, 0.38, 2.3, 12), limestone, tc, { position: [cx, 1.15, cz], outline: 1.05 });
    addToonMesh(group, new THREE.BoxGeometry(0.86, 0.22, 0.86), goldTrim, tc, { position: [cx, 2.38, cz], outline: 1.06 });
    const crystal = addToonMesh(
      group,
      new THREE.OctahedronGeometry(0.28, 0),
      tc.toon(0x93c5fd, { emissive: 0x38bdf8, emissiveIntensity: 0.85 }),
      tc,
      { position: [cx, 2.95, cz], outline: 1.08 },
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    halo.position.set(cx, 2.95, cz);
    group.add(halo);
    crystals.push({ mesh: crystal, halo, baseY: 2.95, phase: ph });
  }

  return {
    group,
    skyTop: 0x171840,
    skyBottom: 0xea8d59,
    ambientHex: 0xede9fe,
    sunHex: 0xffd59e,
    update(elapsed: number) {
      for (const c of clouds) {
        c.mesh.position.x = -14 + (((c.baseX + 14 + elapsed * c.speed) % 28) + 28) % 28;
      }
      r1.rotation.z = elapsed * 0.45;
      r2.rotation.y = elapsed * 0.85;
      r2.rotation.x = 0.35 + Math.sin(elapsed * 0.7) * 0.3;
      r3.rotation.x = -elapsed * 1.1;
      r3.rotation.y = elapsed * 0.6;
      sunCore.rotation.y = -elapsed * 1.3;
      sunCore.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.08);
      pennants.forEach((f, idx) => {
        f.rotation.y = Math.sin(elapsed * 4.2 + idx * 1.3) * 0.28;
      });
      for (const c of crystals) {
        const y = c.baseY + Math.sin(elapsed * 2.4 + c.phase) * 0.16;
        c.mesh.position.y = y;
        c.mesh.rotation.y = elapsed * 1.6 + c.phase;
        c.halo.position.y = y;
        c.halo.scale.setScalar(0.9 + Math.sin(elapsed * 3.6 + c.phase) * 0.18);
      }
    },
  };
}

export function buildMap3D(level: CefrLevel, tc: ToonContext): BuiltMap3D {
  switch (level) {
    case "A1":
      return buildCotswolds3D(tc);
    case "A2":
      return buildLondonThames3D(tc);
    case "B1":
      return buildOxfordLibrary3D(tc);
    case "B2":
      return buildEuropeanCitadel3D(tc);
  }
}
