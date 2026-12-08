import * as THREE from "three";
import type { FighterState, HeroId } from "../types";
import { addToonMesh, type ToonContext } from "./toon-materials";

/**
 * Hệ xương 3D Chibi phong cách Châu Âu cổ điển (Hiệp sĩ Hoàng Gia Anh, Chiến binh Bắc Âu,
 * Kiếm sĩ Ngự Lâm Quân, Pháp sư Học viện Oxford) với khớp xương độc lập và chuyển tiếp mượt.
 */
export interface FighterRig3D {
  heroId: HeroId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  cape: THREE.Group;
  dizzyGroup: THREE.Group;
  normalEyes: THREE.Group;
  koEyes: THREE.Group;
  shadowDisc: THREE.Mesh;
  orbMesh: THREE.Mesh | null;
  orbRing: THREE.Mesh | null;
  hitMeshes: THREE.Mesh[];
  stateTime: number;
  lastState: FighterState;
  initialized: boolean;
}

function makeExtruded(points: Array<[number, number]>, depth = 0.055): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function addEyes(
  headPivot: THREE.Group,
  tc: ToonContext,
  faceX: number,
  eyeY: number,
): { normalEyes: THREE.Group; koEyes: THREE.Group } {
  const normalEyes = new THREE.Group();
  const koEyes = new THREE.Group();
  koEyes.visible = false;

  const darkMat = tc.toon(0x1f1d1e);
  const whiteMat = tc.toon(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.35 });
  const blushMat = tc.toon(0xe88b72);

  for (const zSign of [-1, 1]) {
    const z = zSign * 0.165;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), darkMat);
    eye.position.set(faceX, eyeY, z);
    eye.scale.set(0.55, 1.22, 0.92);
    normalEyes.add(eye);

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), whiteMat);
    spec.position.set(faceX + 0.028, eyeY + 0.026, z - zSign * 0.012);
    normalEyes.add(spec);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), blushMat);
    blush.position.set(faceX - 0.02, eyeY - 0.095, zSign * 0.24);
    blush.scale.set(0.5, 0.45, 1.15);
    normalEyes.add(blush);

    const barGeo = new THREE.BoxGeometry(0.03, 0.14, 0.032);
    const x1 = new THREE.Mesh(barGeo, darkMat);
    x1.position.set(faceX + 0.01, eyeY, z);
    x1.rotation.x = Math.PI / 4;
    const x2 = new THREE.Mesh(barGeo, darkMat);
    x2.position.set(faceX + 0.01, eyeY, z);
    x2.rotation.x = -Math.PI / 4;
    koEyes.add(x1, x2);
  }

  headPivot.add(normalEyes, koEyes);
  return { normalEyes, koEyes };
}

function buildCape(parent: THREE.Group, heroId: HeroId, tc: ToonContext): void {
  const colorMap: Record<HeroId, number> = {
    knight: 0xb91c1c,   // Áo choàng nhung đỏ Hoàng Gia Anh
    axe: 0x1e4d3b,      // Choàng xanh cao nguyên Scotland
    assassin: 0x1d4ed8, // Choàng xanh hoàng gia Ngự Lâm Quân
    mage: 0x312e81,     // Choàng học viện xanh indigo Oxford
  };
  const capeGeo = makeExtruded(
    [
      [0.04, 0.02],
      [-0.38, -0.68],
      [-0.14, -0.76],
      [0.06, -0.62],
    ],
    heroId === "knight" || heroId === "assassin" ? 0.56 : 0.46,
  );
  addToonMesh(parent, capeGeo, tc.toon(colorMap[heroId]), tc, {
    outline: [1.06, 1.04, 1.05],
  });
}

function buildLeg(parent: THREE.Group, heroId: HeroId, tc: ToonContext): void {
  const palettes: Record<HeroId, { thigh: number; boot: number }> = {
    knight: { thigh: 0x475569, boot: 0xcbd5e1 },   // Giáp chân bạc
    axe: { thigh: 0x5c3a21, boot: 0x3f2718 },      // Ủng da Bắc Âu
    assassin: { thigh: 0x1e293b, boot: 0x78350f }, // Ủng da cao Ngự Lâm Quân
    mage: { thigh: 0x1e1b4b, boot: 0x581c87 },     // Hài học giả
  };
  const c = palettes[heroId];

  addToonMesh(parent, new THREE.CapsuleGeometry(0.105, 0.14, 6, 12), tc.toon(c.thigh), tc, {
    position: [0, -0.14, 0],
    outline: 1.08,
  });
  addToonMesh(parent, new THREE.SphereGeometry(0.135, 14, 12), tc.toon(c.boot), tc, {
    position: [0.05, -0.31, 0],
    scale: [1.28, 0.72, 0.96],
    outline: 1.08,
  });
}

function buildTorso(bodyPivot: THREE.Group, heroId: HeroId, tc: ToonContext): void {
  if (heroId === "knight") {
    // Giáp ngực bạc-xanh Hoàng Gia Anh + cầu vai viền vàng + thánh giá hoàng kim
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.28, 0.32, 0.52, 16), tc.toon(0x1e3a8a), tc, {
      position: [0, 0.63, 0],
      outline: 1.06,
    });
    // Tấm giáp ngực thép sáng phía trên
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.295, 0.305, 0.24, 16), tc.toon(0xcbd5e1), tc, {
      position: [0, 0.75, 0],
      outline: 1.04,
    });
    // Cầu vai thép viền vàng hoàng gia
    for (const zSign of [-1, 1]) {
      addToonMesh(bodyPivot, new THREE.SphereGeometry(0.165, 14, 12), tc.toon(0xdbe4ee), tc, {
        position: [-0.02, 0.81, zSign * 0.28],
        scale: [1.05, 0.85, 0.9],
        outline: 1.08,
      });
      addToonMesh(bodyPivot, new THREE.TorusGeometry(0.13, 0.022, 8, 14), tc.toon(0xf59e0b), tc, {
        position: [-0.02, 0.75, zSign * 0.28],
        rotation: [Math.PI / 2, 0, 0],
        outline: false,
      });
    }
    // Huy hiệu chữ thập vàng trên ngực
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.05, 0.2, 0.055), tc.toon(0xfacc15), tc, {
      position: [0.31, 0.73, 0],
      outline: false,
    });
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.05, 0.055, 0.16), tc.toon(0xfacc15), tc, {
      position: [0.31, 0.75, 0],
      outline: false,
    });
    // Thắt lưng đỏ-vàng hoàng gia
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.328, 0.338, 0.085, 16), tc.toon(0xb91c1c), tc, {
      position: [0, 0.45, 0],
      outline: 1.04,
    });
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.08, 0.11, 0.12), tc.toon(0xfacc15), tc, {
      position: [0.32, 0.45, 0],
      outline: 1.1,
    });
    return;
  }

  if (heroId === "axe") {
    // Chiến binh Bắc Âu / Scotland: áo chẽn đỏ-xanh kẻ sọc + cổ lông cừu kem + đai da khóa đồng
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.28, 0.33, 0.52, 16), tc.toon(0x991b1b), tc, {
      position: [0, 0.63, 0],
      outline: 1.06,
    });
    // Dải tartan xanh lục ngang ngực
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.305, 0.318, 0.14, 16), tc.toon(0x166534), tc, {
      position: [0, 0.63, 0],
      outline: false,
    });
    // Cổ áo lông thú dày vùng cao nguyên Bắc Âu
    addToonMesh(bodyPivot, new THREE.TorusGeometry(0.28, 0.085, 10, 18), tc.toon(0xf3ece0), tc, {
      position: [0, 0.85, 0],
      rotation: [Math.PI / 2, 0, 0],
      outline: 1.07,
    });
    // Đai da nâu bản to + khóa đồng Celtic
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.34, 0.348, 0.095, 16), tc.toon(0x5c3419), tc, {
      position: [0, 0.43, 0],
      outline: 1.04,
    });
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), tc.toon(0xf59e0b), tc, {
      position: [0.33, 0.43, 0],
      rotation: [0, 0, Math.PI / 2],
      outline: 1.12,
    });
    return;
  }

  if (heroId === "assassin") {
    // Kiếm sĩ Ngự Lâm Quân: áo choàng xanh hoàng gia + cổ áo ren trắng + dây lưng đỏ thẫm
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.27, 0.33, 0.52, 16), tc.toon(0x1d4ed8), tc, {
      position: [0, 0.63, 0],
      outline: 1.06,
    });
    // Cổ áo xếp nếp trắng kiểu Phục Hưng châu Âu
    addToonMesh(bodyPivot, new THREE.TorusGeometry(0.27, 0.075, 10, 18), tc.toon(0xf8fafc), tc, {
      position: [0, 0.84, 0],
      rotation: [Math.PI / 2, 0.08, 0],
      outline: 1.07,
    });
    // Huy hiệu hoa bách hợp / chữ thập vàng trên áo Ngự Lâm
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.05, 0.18, 0.05), tc.toon(0xfde047), tc, {
      position: [0.3, 0.65, 0],
      outline: false,
    });
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.05, 0.05, 0.14), tc.toon(0xfde047), tc, {
      position: [0.3, 0.66, 0],
      outline: false,
    });
    // Dải lụa đỏ quấn eo
    addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.326, 0.336, 0.09, 16), tc.toon(0xdc2626), tc, {
      position: [0, 0.44, 0],
      outline: 1.04,
    });
    addToonMesh(bodyPivot, new THREE.BoxGeometry(0.06, 0.1, 0.11), tc.toon(0xfacc15), tc, {
      position: [0.32, 0.44, 0],
      outline: 1.1,
    });
    return;
  }

  // Pháp sư Học viện Oxford: áo chùng xanh đêm + khăn học vị đỏ-vàng + đai vàng
  addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.25, 0.4, 0.56, 18), tc.toon(0x1e1b4b), tc, {
    position: [0, 0.61, 0],
    outline: 1.06,
  });
  // Khăn cổ học viện Oxford viền đỏ
  addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.26, 0.35, 0.14, 16), tc.toon(0x991b1b), tc, {
    position: [0, 0.82, 0],
    outline: 1.05,
  });
  // Dải vạt vàng học giả chạy dọc phía trước
  addToonMesh(bodyPivot, new THREE.BoxGeometry(0.08, 0.36, 0.18), tc.toon(0xd97706), tc, {
    position: [0.31, 0.5, 0],
    rotation: [0, 0, 0.18],
    outline: 1.08,
  });
  // Đai vàng + huy hiệu tinh tú
  addToonMesh(bodyPivot, new THREE.CylinderGeometry(0.34, 0.355, 0.075, 16), tc.toon(0xf59e0b), tc, {
    position: [0, 0.47, 0],
    outline: false,
  });
  addToonMesh(bodyPivot, new THREE.BoxGeometry(0.07, 0.095, 0.11), tc.toon(0xfef08a), tc, {
    position: [0.33, 0.47, 0],
    outline: 1.1,
  });
}

function buildHead(
  headPivot: THREE.Group,
  heroId: HeroId,
  tc: ToonContext,
): { normalEyes: THREE.Group; koEyes: THREE.Group } {
  const skinMat = tc.toon(0xf6c9a2);

  if (heroId === "knight") {
    // Mũ giáp thép bạc Hoàng Gia Anh + viền vàng + chùm lông vũ đỏ rực uốn cong
    addToonMesh(headPivot, new THREE.SphereGeometry(0.5, 22, 18), tc.toon(0xcbd5e1), tc, {
      position: [0, 0.42, 0],
      scale: [1.02, 1.06, 1.02],
      outline: 1.055,
    });
    // Đỉnh mào vàng trên mũ giáp
    addToonMesh(headPivot, new THREE.BoxGeometry(0.38, 0.08, 0.08), tc.toon(0xf59e0b), tc, {
      position: [0.02, 0.92, 0],
      outline: 1.08,
    });
    // Chùm lông vũ đỏ hoàng gia uốn lượn về sau (-X)
    const plumePts: Array<[number, number, number]> = [
      [-0.04, 1.04, 0.13],
      [-0.22, 1.07, 0.14],
      [-0.4, 0.98, 0.13],
      [-0.54, 0.82, 0.11],
    ];
    for (const [px, py, pr] of plumePts) {
      addToonMesh(headPivot, new THREE.SphereGeometry(pr, 12, 10), tc.toon(0xdc2626), tc, {
        position: [px, py, 0],
        scale: [1.15, 0.92, 0.78],
        outline: 1.09,
      });
    }
    // Khe visor lộ mặt sáng
    addToonMesh(
      headPivot,
      new THREE.CylinderGeometry(0.455, 0.455, 0.24, 18, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
      skinMat,
      tc,
      { position: [0.055, 0.36, 0], rotation: [0, Math.PI / 2, 0], outline: false },
    );
    // Vành che trán giáp viền vàng
    addToonMesh(
      headPivot,
      new THREE.CylinderGeometry(0.52, 0.54, 0.08, 20, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      tc.toon(0xf59e0b),
      tc,
      { position: [0.03, 0.49, 0], rotation: [0, Math.PI / 2, 0], outline: 1.04 },
    );
    return addEyes(headPivot, tc, 0.505, 0.36);
  }

  if (heroId === "axe") {
    // Chiến binh Bắc Âu: đầu chibi + tóc/râu nâu đỏ + mũ sắt có 2 sừng cong màu ngà đặc trưng!
    addToonMesh(headPivot, new THREE.SphereGeometry(0.46, 20, 16), skinMat, tc, {
      position: [0, 0.4, 0],
      outline: 1.055,
    });
    // Râu/tóc mai nâu cam gọn gàng vùng cằm (thấp hơn mắt để tuyệt đối không che mắt)
    addToonMesh(
      headPivot,
      new THREE.SphereGeometry(0.468, 20, 14, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38),
      tc.toon(0x9a4a24),
      tc,
      { position: [0, 0.4, 0], outline: 1.04 },
    );
    // Mũ sắt Viking bán cầu + viền đai vàng
    addToonMesh(
      headPivot,
      new THREE.SphereGeometry(0.51, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      tc.toon(0x64748b),
      tc,
      { position: [-0.01, 0.45, 0], scale: [1.04, 1.02, 1.04], outline: 1.055 },
    );
    addToonMesh(headPivot, new THREE.CylinderGeometry(0.525, 0.525, 0.09, 22), tc.toon(0xd97706), tc, {
      position: [-0.01, 0.48, 0],
      outline: 1.04,
    });
    // Hai chiếc sừng cong màu ngà 2 bên mũ
    for (const zSign of [-1, 1]) {
      const horn = new THREE.Group();
      horn.position.set(0.02, 0.66, zSign * 0.46);
      horn.rotation.x = zSign * 0.55;
      addToonMesh(horn, new THREE.ConeGeometry(0.11, 0.44, 10), tc.toon(0xfef9e7), tc, {
        position: [0, 0.18, 0],
        rotation: [0, 0, -0.18],
        outline: 1.09,
      });
      headPivot.add(horn);
    }
    return addEyes(headPivot, tc, 0.478, 0.39);
  }

  if (heroId === "assassin") {
    // Kiếm sĩ Ngự Lâm Quân: đầu chibi + tóc nâu + mũ Cavalier vành rộng nghiêng gắn lông vũ trắng-vàng!
    addToonMesh(headPivot, new THREE.SphereGeometry(0.445, 20, 16), skinMat, tc, {
      position: [0, 0.38, 0],
      outline: 1.055,
    });
    // Mái tóc nâu gọn phía sau đầu
    addToonMesh(
      headPivot,
      new THREE.SphereGeometry(0.465, 18, 14, Math.PI * 0.35, Math.PI * 1.3, 0, Math.PI * 0.72),
      tc.toon(0x452b1a),
      tc,
      { position: [-0.03, 0.4, 0], outline: 1.04 },
    );
    // Vành mũ Ngự Lâm Quân rộng hơi nghiêng đầy phong cách
    addToonMesh(headPivot, new THREE.CylinderGeometry(0.76, 0.8, 0.075, 24), tc.toon(0x1e3a8a), tc, {
      position: [-0.02, 0.66, 0],
      rotation: [0.12, 0, 0.08],
      outline: [1.035, 1.32, 1.035],
    });
    // Thân mũ trụ tròn + dải băng đỏ-vàng
    addToonMesh(headPivot, new THREE.CylinderGeometry(0.43, 0.47, 0.36, 20), tc.toon(0x1d4ed8), tc, {
      position: [-0.02, 0.86, 0],
      rotation: [0.1, 0, 0.06],
      outline: 1.055,
    });
    addToonMesh(headPivot, new THREE.CylinderGeometry(0.468, 0.478, 0.1, 20), tc.toon(0xdc2626), tc, {
      position: [-0.02, 0.72, 0],
      rotation: [0.1, 0, 0.06],
      outline: false,
    });
    // Chiếc lông vũ trắng uốn cong nổi bật bên hông mũ
    const featherPts: Array<[number, number, number, number]> = [
      [-0.08, 0.94, 0.42, 0.11],
      [-0.28, 1.04, 0.46, 0.13],
      [-0.5, 1.02, 0.44, 0.12],
      [-0.68, 0.9, 0.38, 0.09],
    ];
    for (const [fx, fy, fz, fr] of featherPts) {
      addToonMesh(headPivot, new THREE.SphereGeometry(fr, 10, 8), tc.toon(0xf8fafc), tc, {
        position: [fx, fy, fz],
        scale: [1.3, 0.78, 0.65],
        outline: 1.09,
      });
    }
    return addEyes(headPivot, tc, 0.44, 0.37);
  }

  // Pháp sư Học viện Oxford: nón phù thủy châu Âu chóp cong màu xanh đêm + đai vàng + ngôi sao vàng!
  addToonMesh(headPivot, new THREE.SphereGeometry(0.44, 20, 16), skinMat, tc, {
    position: [0, 0.38, 0],
    outline: 1.055,
  });
  addToonMesh(
    headPivot,
    new THREE.SphereGeometry(0.465, 18, 14, Math.PI * 0.3, Math.PI * 1.4, 0, Math.PI * 0.72),
    tc.toon(0x312e81),
    tc,
    { position: [-0.03, 0.4, 0], outline: 1.04 },
  );
  // Vành nón phù thủy rộng xanh indigo
  addToonMesh(headPivot, new THREE.CylinderGeometry(0.84, 0.88, 0.08, 26), tc.toon(0x1e1b4b), tc, {
    position: [-0.02, 0.67, 0],
    rotation: [0, 0, 0.06],
    outline: [1.035, 1.35, 1.035],
  });
  // Dải băng vàng hoàng gia + khóa đỏ ruby
  addToonMesh(headPivot, new THREE.CylinderGeometry(0.45, 0.5, 0.13, 20), tc.toon(0xf59e0b), tc, {
    position: [-0.02, 0.76, 0],
    outline: 1.04,
  });
  addToonMesh(headPivot, new THREE.BoxGeometry(0.08, 0.13, 0.15), tc.toon(0xdc2626), tc, {
    position: [0.46, 0.76, 0],
    outline: 1.1,
  });
  // Chóp nón phù thủy nhọn cong nhẹ + ngôi sao vàng nhỏ
  addToonMesh(headPivot, new THREE.ConeGeometry(0.45, 0.74, 18), tc.toon(0x312e81), tc, {
    position: [-0.07, 1.15, 0],
    rotation: [0, 0, 0.18],
    outline: 1.06,
  });
  addToonMesh(headPivot, new THREE.OctahedronGeometry(0.085, 0), tc.toon(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.4 }), tc, {
    position: [0.16, 1.06, 0.18],
    outline: false,
  });
  return addEyes(headPivot, tc, 0.435, 0.36);
}

function buildWeaponArm(
  rightArm: THREE.Group,
  heroId: HeroId,
  tc: ToonContext,
): { orbMesh: THREE.Mesh | null; orbRing: THREE.Mesh | null } {
  const handColor: Record<HeroId, number> = {
    knight: 0xcbd5e1,
    axe: 0xf6c9a2,
    assassin: 0xf8fafc,
    mage: 0xf6c9a2,
  };

  if (heroId === "mage" || heroId === "assassin") {
    addToonMesh(rightArm, new THREE.CylinderGeometry(0.09, 0.11, 0.18, 12), tc.toon(0xf8fafc), tc, {
      position: [0.06, 0, 0],
      rotation: [0, 0, -Math.PI / 2],
      outline: 1.08,
    });
  }

  addToonMesh(rightArm, new THREE.SphereGeometry(0.115, 12, 10), tc.toon(handColor[heroId]), tc, {
    position: [0.16, 0, 0],
    outline: 1.09,
  });

  if (heroId === "knight") {
    // Thánh kiếm Excalibur chuôi vàng hoàng kim + lưỡi kiếm bản rộng
    const sword = new THREE.Group();
    sword.position.set(0.22, 0.02, 0);
    sword.rotation.z = 0.08;
    addToonMesh(sword, new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), tc.toon(0x1e3a8a), tc, {
      position: [-0.1, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      outline: 1.12,
    });
    addToonMesh(sword, new THREE.SphereGeometry(0.065, 10, 10), tc.toon(0xfacc15), tc, {
      position: [-0.23, 0, 0],
      outline: 1.1,
    });
    addToonMesh(sword, new THREE.BoxGeometry(0.09, 0.42, 0.09), tc.toon(0xf59e0b), tc, {
      position: [0.04, 0, 0],
      outline: 1.1,
    });
    const bladeGeo = makeExtruded(
      [
        [0.08, -0.105],
        [0.86, -0.075],
        [1.1, 0],
        [0.86, 0.075],
        [0.08, 0.105],
      ],
      0.045,
    );
    addToonMesh(sword, bladeGeo, tc.toon(0xe2e8f0), tc, {
      outline: [1.03, 1.12, 1.3],
    });
    rightArm.add(sword);
    return { orbMesh: null, orbRing: null };
  }

  if (heroId === "axe") {
    // Chiến rìu 2 lưỡi Celtic đặt gọn phía trước tay phải (không bao giờ cắt xuyên người)
    const axe = new THREE.Group();
    axe.position.set(0.28, 0.0, 0.08);
    axe.rotation.z = -0.32;
    addToonMesh(axe, new THREE.CylinderGeometry(0.044, 0.048, 0.88, 10), tc.toon(0x6b3f23), tc, {
      position: [0, 0.28, 0],
      outline: 1.1,
    });
    // Khuyên vàng cổ rìu
    addToonMesh(axe, new THREE.CylinderGeometry(0.062, 0.062, 0.12, 10), tc.toon(0xf59e0b), tc, {
      position: [0, 0.56, 0],
      outline: false,
    });
    // Lưỡi rìu chính phía trước (+X)
    const frontGeo = makeExtruded(
      [
        [0.04, 0.42],
        [0.34, 0.29],
        [0.42, 0.55],
        [0.32, 0.8],
        [0.04, 0.67],
      ],
      0.055,
    );
    addToonMesh(axe, frontGeo, tc.toon(0xcbd5e1), tc, {
      outline: [1.06, 1.06, 1.28],
    });
    // Lưỡi rìu đối xứng phía sau (-X) kiểu Celtic double-axe
    const backGeo = makeExtruded(
      [
        [-0.04, 0.44],
        [-0.3, 0.34],
        [-0.36, 0.55],
        [-0.28, 0.76],
        [-0.04, 0.65],
      ],
      0.05,
    );
    addToonMesh(axe, backGeo, tc.toon(0x94a3b8), tc, {
      outline: [1.06, 1.06, 1.28],
    });
    rightArm.add(axe);
    return { orbMesh: null, orbRing: null };
  }

  if (heroId === "assassin") {
    // Kiếm liễu Rapier châu Âu thanh mảnh có chuôi lồng vàng hoàng gia
    const rapier = new THREE.Group();
    rapier.position.set(0.2, 0.01, 0);
    addToonMesh(rapier, new THREE.CylinderGeometry(0.032, 0.032, 0.2, 10), tc.toon(0x78350f), tc, {
      position: [-0.08, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      outline: 1.12,
    });
    // Chuôi bảo vệ hình chén vàng
    addToonMesh(rapier, new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), tc.toon(0xf59e0b), tc, {
      position: [0.06, 0, 0],
      rotation: [0, 0, Math.PI / 2],
      outline: 1.1,
    });
    // Lưỡi kiếm liễu dài thanh thoát
    const bladeGeo = makeExtruded(
      [
        [0.06, -0.048],
        [0.92, -0.028],
        [1.12, 0],
        [0.92, 0.028],
        [0.06, 0.048],
      ],
      0.032,
    );
    addToonMesh(rapier, bladeGeo, tc.toon(0xe2e8f0), tc, {
      outline: [1.03, 1.16, 1.34],
    });
    rightArm.add(rapier);
    return { orbMesh: null, orbRing: null };
  }

  // Pháp sư Học viện Oxford: Quyền trượng Thiên văn (vòng cầu tinh tú vàng xoay quanh cầu lam sáng!)
  const staff = new THREE.Group();
  staff.position.set(0.14, 0.01, 0);
  addToonMesh(staff, new THREE.CylinderGeometry(0.04, 0.046, 0.96, 10), tc.toon(0x5c3419), tc, {
    position: [0.24, 0, 0],
    rotation: [0, 0, Math.PI / 2],
    outline: 1.1,
  });
  // Vòng thiên văn bằng vàng xoay quanh quả cầu
  const orbRing = addToonMesh(
    staff,
    new THREE.TorusGeometry(0.24, 0.028, 8, 22),
    tc.toon(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.3 }),
    tc,
    { position: [0.88, 0, 0], rotation: [0.6, 0.4, 0], outline: 1.06 },
  );
  // Cầu năng lượng xanh lam-vàng học viện
  const orbMat = tc.toon(0x60a5fa, { emissive: 0x38bdf8, emissiveIntensity: 0.65 });
  const orbMesh = addToonMesh(staff, new THREE.SphereGeometry(0.17, 18, 14), orbMat, tc, {
    position: [0.88, 0, 0],
    outline: 1.08,
  });
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 14, 12),
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  halo.position.set(0.88, 0, 0);
  staff.add(halo);

  rightArm.add(staff);
  return { orbMesh, orbRing };
}

export function createFighterRig3D(heroId: HeroId, tc: ToonContext): FighterRig3D {
  const root = new THREE.Group();

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 24),
    new THREE.MeshBasicMaterial({
      color: 0x1a1917,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  root.add(shadowDisc);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(0, 0.38, -0.15);
  buildLeg(leftLeg, heroId, tc);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0, 0.38, 0.15);
  buildLeg(rightLeg, heroId, tc);
  bodyPivot.add(rightLeg);

  buildTorso(bodyPivot, heroId, tc);

  const cape = new THREE.Group();
  cape.position.set(-0.27, 0.84, 0);
  buildCape(cape, heroId, tc);
  bodyPivot.add(cape);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.88, 0);
  const { normalEyes, koEyes } = buildHead(headPivot, heroId, tc);
  bodyPivot.add(headPivot);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.08, 0.68, 0.33);
  const { orbMesh, orbRing } = buildWeaponArm(rightArm, heroId, tc);
  bodyPivot.add(rightArm);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.06, 0.68, -0.32);
  addToonMesh(
    leftArm,
    new THREE.SphereGeometry(0.11, 12, 10),
    tc.toon(heroId === "knight" ? 0xcbd5e1 : heroId === "assassin" ? 0xf8fafc : 0xf6c9a2),
    tc,
    { position: [0.1, -0.04, 0], outline: 1.1 },
  );
  bodyPivot.add(leftArm);

  const dizzyGroup = new THREE.Group();
  dizzyGroup.visible = false;
  dizzyGroup.position.set(-0.95, 0.92, 0);
  const starGeo = new THREE.OctahedronGeometry(0.085, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.22);
    dizzyGroup.add(star);
  }
  root.add(dizzyGroup);

  const hitMeshes: THREE.Mesh[] = [];
  bodyPivot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material !== tc.outlineMat) {
      hitMeshes.push(obj);
    }
  });

  return {
    heroId,
    root,
    bodyPivot,
    headPivot,
    leftLeg,
    rightLeg,
    rightArm,
    leftArm,
    cape,
    dizzyGroup,
    normalEyes,
    koEyes,
    shadowDisc,
    orbMesh,
    orbRing,
    hitMeshes,
    stateTime: 0,
    lastState: "idle",
    initialized: false,
  };
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function updateFighterRig3D(
  rig: FighterRig3D,
  state: FighterState,
  elapsed: number,
  dt: number,
  facingSign: 1 | -1,
): void {
  if (state !== rig.lastState) {
    rig.lastState = state;
    rig.stateTime = 0;
  } else {
    rig.stateTime += dt;
  }

  const t = rig.stateTime;
  const isKo = state === "ko";
  rig.normalEyes.visible = !isKo;
  rig.koEyes.visible = isKo;
  rig.dizzyGroup.visible = isKo;

  if (rig.orbRing) {
    rig.orbRing.rotation.y = elapsed * 2.2;
    rig.orbRing.rotation.x = 0.6 + Math.sin(elapsed * 1.8) * 0.35;
  }

  const baseYaw = facingSign === 1 ? -0.24 : Math.PI + 0.24;
  if (!rig.initialized) {
    rig.root.rotation.y = baseYaw;
    rig.initialized = true;
  }

  let rootYaw = baseYaw;
  let bodyX = 0;
  let bodyY = 0;
  let bodyRotY = 0;
  let bodyRotZ = 0;
  let bodyScaleX = 1;
  let bodyScaleY = 1;
  let bodyScaleZ = 1;
  let headRotZ = 0;
  let leftLegZ = 0;
  let rightLegZ = 0;
  let rightArmX = 0.08;
  let rightArmY = 0.68;
  let rightArmRotY = 0;
  let rightArmRotZ = 0;
  let leftArmRotZ = 0;
  let capeRotZ = -0.08;
  let shadowX = 0;
  let shadowScaleX = 1;
  let shadowScaleZ = 1;
  let blendSpeed = 16;

  if (state === "idle") {
    const breath = Math.sin(elapsed * 3.1 + (facingSign === 1 ? 0 : 1.7));
    bodyY = breath * 0.03;
    bodyScaleX = 1 - breath * 0.015;
    bodyScaleY = 1 + breath * 0.024;
    bodyScaleZ = 1 - breath * 0.015;
    headRotZ = breath * 0.035;
    rightArmRotZ = breath * 0.065;
    capeRotZ = -0.08 + Math.sin(elapsed * 2.6) * 0.075;
    blendSpeed = 12;
    if (rig.orbMesh) {
      rig.orbMesh.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.07);
    }
  } else if (state === "dash") {
    const stride = Math.sin(elapsed * 24);
    const lowLean = rig.heroId === "assassin" ? -0.36 : -0.26;
    bodyRotZ = lowLean;
    bodyY = Math.abs(stride) * 0.11;
    rootYaw = baseYaw + facingSign * 0.34;
    leftLegZ = stride * 0.72;
    rightLegZ = -stride * 0.72;
    capeRotZ = -0.58 - Math.abs(stride) * 0.18;
    if (rig.heroId === "mage") {
      rightArmX = 0.02;
      rightArmRotZ = 0.12;
      if (rig.orbMesh) rig.orbMesh.scale.setScalar(1.18 + Math.sin(elapsed * 18) * 0.08);
    } else if (rig.heroId === "assassin") {
      rightArmRotZ = -0.18;
      leftArmRotZ = 0.42;
    } else {
      rightArmRotZ = 1.25;
      bodyRotY = -0.35;
    }
    blendSpeed = 20;
  } else if (state === "attack") {
    const p = Math.min(1, t / 0.56);
    blendSpeed = 28;
    if (rig.heroId === "mage") {
      const thrust = Math.sin(Math.min(1, p * 1.15) * Math.PI);
      bodyRotZ = -0.16 * thrust;
      bodyScaleX = 1 + thrust * 0.05;
      bodyScaleY = 1 - thrust * 0.04;
      rightArmX = 0.08 + thrust * 0.34;
      rightArmRotZ = thrust * 0.16;
      capeRotZ = -0.34 * thrust;
      if (rig.orbMesh) rig.orbMesh.scale.setScalar(1 + thrust * 0.45);
    } else if (rig.heroId === "assassin") {
      // Kiếm sĩ Ngự Lâm đâm kiếm liễu chớp nhoáng 2 nhịp (lunge)
      const lunge = Math.sin(p * Math.PI * 2.1);
      bodyRotZ = -0.28;
      bodyRotY = lunge * 0.58;
      rightArmX = 0.08 + Math.abs(lunge) * 0.32;
      rightArmRotZ = lunge * 0.95;
      rightArmRotY = -lunge * 0.42;
      leftArmRotZ = 0.65;
      capeRotZ = -0.54;
    } else {
      const strike = Math.min(1, p / 0.24);
      const strikeEase = 1 - Math.pow(1 - strike, 3);
      const recover = p > 0.52 ? (p - 0.52) / 0.48 : 0;
      const recoverEase = recover * recover * (3 - 2 * recover);

      rightArmRotZ = 1.25 - strikeEase * 2.3 + recoverEase * 1.05;
      bodyRotZ = 0.12 - strikeEase * 0.5 + recoverEase * 0.38;
      bodyRotY = -0.35 + strikeEase * 1.05 - recoverEase * 0.7;
      bodyScaleX = 1 + Math.sin(strike * Math.PI) * 0.07;
      bodyScaleY = 1 - Math.sin(strike * Math.PI) * 0.06;
      capeRotZ = -0.22 - strikeEase * 0.42 + recoverEase * 0.35;
    }
  } else if (state === "hurt") {
    const p = Math.min(1, t / 0.46);
    const recoil = Math.sin(p * Math.PI);
    const snap = Math.exp(-t * 9);
    bodyRotZ = 0.36 * recoil;
    bodyX = -0.24 * recoil;
    bodyY = Math.sin(p * Math.PI) * 0.06;
    bodyScaleX = 1 - snap * 0.11;
    bodyScaleY = 1 + snap * 0.11;
    bodyScaleZ = 1 - snap * 0.06;
    headRotZ = 0.24 * recoil;
    rightArmRotZ = -0.35 * recoil;
    leftArmRotZ = 0.32 * recoil;
    capeRotZ = 0.28 * recoil;
    blendSpeed = 24;
  } else if (state === "ko") {
    const fall = Math.min(1, t / 0.46);
    const easeOutBounce =
      fall < 0.72
        ? (fall / 0.72) * (fall / 0.72)
        : 1 - Math.sin(((fall - 0.72) / 0.28) * Math.PI) * 0.08;

    bodyRotZ = easeOutBounce * (Math.PI * 0.49);
    bodyX = -easeOutBounce * 0.36;
    bodyY = easeOutBounce * 0.34;
    leftLegZ = -0.28 * easeOutBounce;
    rightLegZ = 0.18 * easeOutBounce;
    rightArmRotZ = -0.65 * easeOutBounce;
    capeRotZ = 0.25 * easeOutBounce;
    shadowX = -0.62 * easeOutBounce;
    shadowScaleX = 1 + easeOutBounce * 0.85;
    shadowScaleZ = 0.95;
    blendSpeed = 22;

    rig.dizzyGroup.rotation.y = elapsed * 4.2;
    rig.dizzyGroup.position.y = 0.88 + Math.sin(elapsed * 5) * 0.04;
  } else if (state === "victory") {
    const hop = Math.abs(Math.sin(elapsed * 5.2));
    bodyY = hop * 0.36;
    bodyRotY = Math.sin(elapsed * 2.6) * 0.24;
    bodyScaleX = 1 - hop * 0.04;
    bodyScaleY = 1 + hop * 0.06;
    rightArmRotZ = 0.85 + hop * 0.35;
    leftArmRotZ = 0.65 + hop * 0.25;
    capeRotZ = -0.2 - hop * 0.25;
    shadowScaleX = 1 - hop * 0.22;
    shadowScaleZ = 1 - hop * 0.22;
    blendSpeed = 15;
  }

  rig.root.rotation.y = damp(rig.root.rotation.y, rootYaw, blendSpeed, dt);
  rig.bodyPivot.position.x = damp(rig.bodyPivot.position.x, bodyX, blendSpeed, dt);
  rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, bodyY, blendSpeed, dt);
  rig.bodyPivot.rotation.y = damp(rig.bodyPivot.rotation.y, bodyRotY, blendSpeed, dt);
  rig.bodyPivot.rotation.z = damp(rig.bodyPivot.rotation.z, bodyRotZ, blendSpeed, dt);
  rig.bodyPivot.scale.x = damp(rig.bodyPivot.scale.x, bodyScaleX, blendSpeed, dt);
  rig.bodyPivot.scale.y = damp(rig.bodyPivot.scale.y, bodyScaleY, blendSpeed, dt);
  rig.bodyPivot.scale.z = damp(rig.bodyPivot.scale.z, bodyScaleZ, blendSpeed, dt);
  rig.headPivot.rotation.z = damp(rig.headPivot.rotation.z, headRotZ, blendSpeed, dt);
  rig.leftLeg.rotation.z = damp(rig.leftLeg.rotation.z, leftLegZ, blendSpeed, dt);
  rig.rightLeg.rotation.z = damp(rig.rightLeg.rotation.z, rightLegZ, blendSpeed, dt);
  rig.rightArm.position.x = damp(rig.rightArm.position.x, rightArmX, blendSpeed, dt);
  rig.rightArm.position.y = damp(rig.rightArm.position.y, rightArmY, blendSpeed, dt);
  rig.rightArm.rotation.y = damp(rig.rightArm.rotation.y, rightArmRotY, blendSpeed, dt);
  rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, rightArmRotZ, blendSpeed, dt);
  rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, leftArmRotZ, blendSpeed, dt);
  rig.cape.rotation.z = damp(rig.cape.rotation.z, capeRotZ, blendSpeed, dt);
  rig.shadowDisc.position.x = damp(rig.shadowDisc.position.x, shadowX, blendSpeed, dt);
  rig.shadowDisc.scale.x = damp(rig.shadowDisc.scale.x, shadowScaleX, blendSpeed, dt);
  rig.shadowDisc.scale.z = damp(rig.shadowDisc.scale.z, shadowScaleZ, blendSpeed, dt);
}
