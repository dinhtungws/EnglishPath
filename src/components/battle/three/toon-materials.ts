import * as THREE from "three";

/**
 * Hệ thống vật liệu 3D Toon-Shading (Cel-Shaded anime) + viền mực đen inverted-hull
 * dùng chung cho toàn bộ nhân vật, bản đồ và đạo cụ 3D để đồng bộ 100% style video mẫu.
 */

export const TOON_INK_HEX = 0x222020;

export interface ToonContext {
  gradientMap: THREE.DataTexture;
  outlineMat: THREE.MeshBasicMaterial;
  matCache: Map<string, THREE.MeshToonMaterial>;
  toon: (color: number, opts?: { emissive?: number; emissiveIntensity?: number; side?: THREE.Side }) => THREE.MeshToonMaterial;
  dispose: () => void;
}

/** Tạo bảng màu bậc thang 3 tông phẳng (tối -> trung gian -> sáng) đặc trưng của Cel-Shading. */
function buildToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([
    132, 132, 132, 255,
    208, 208, 208, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createToonContext(): ToonContext {
  const gradientMap = buildToonGradient();
  const outlineMat = new THREE.MeshBasicMaterial({
    color: TOON_INK_HEX,
    side: THREE.BackSide,
  });
  const matCache = new Map<string, THREE.MeshToonMaterial>();

  const toon = (
    color: number,
    opts?: { emissive?: number; emissiveIntensity?: number; side?: THREE.Side },
  ): THREE.MeshToonMaterial => {
    const key = `${color}|${opts?.emissive ?? -1}|${opts?.emissiveIntensity ?? 0}|${opts?.side ?? THREE.FrontSide}`;
    const existing = matCache.get(key);
    if (existing) return existing;

    const mat = new THREE.MeshToonMaterial({
      color,
      gradientMap,
      emissive: opts?.emissive ?? 0x000000,
      emissiveIntensity: opts?.emissiveIntensity ?? 0,
      side: opts?.side ?? THREE.FrontSide,
    });
    matCache.set(key, mat);
    return mat;
  };

  const dispose = () => {
    gradientMap.dispose();
    outlineMat.dispose();
    matCache.forEach((m) => m.dispose());
    matCache.clear();
  };

  return { gradientMap, outlineMat, matCache, toon, dispose };
}

/**
 * Tạo mesh Toon-Shaded kèm lớp viền mực đen inverted-hull sắc nét (không dùng wireframe thô).
 * Hỗ trợ nở viền không đều (scaleX/Y/Z) để các thanh kiếm/mũ mỏng giữ viền đều mắt.
 */
export function addToonMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  tc: ToonContext,
  opts?: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: [number, number, number];
    outline?: number | [number, number, number] | false;
    castShadow?: boolean;
    receiveShadow?: boolean;
  },
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  if (opts?.position) mesh.position.set(...opts.position);
  if (opts?.rotation) mesh.rotation.set(...opts.rotation);
  if (opts?.scale) mesh.scale.set(...opts.scale);
  mesh.castShadow = opts?.castShadow ?? true;
  mesh.receiveShadow = opts?.receiveShadow ?? true;

  const outline = opts?.outline ?? 1.055;
  if (outline !== false) {
    const outMesh = new THREE.Mesh(geometry, tc.outlineMat);
    if (Array.isArray(outline)) {
      outMesh.scale.set(outline[0], outline[1], outline[2]);
    } else {
      outMesh.scale.setScalar(outline);
    }
    outMesh.castShadow = false;
    outMesh.receiveShadow = false;
    mesh.add(outMesh);
  }

  parent.add(mesh);
  return mesh;
}

/** Dọn dẹp sạch geometry & material riêng (trừ vật liệu dùng chung trong ToonContext). */
export function disposeGroup(root: THREE.Object3D, sharedMaterials?: Set<THREE.Material>): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && (!sharedMaterials || !sharedMaterials.has(m))) {
          m.dispose();
        }
      }
    }
  });
}
