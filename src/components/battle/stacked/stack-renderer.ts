/**
 * Sprite-stacking software rasterizer following `sprite-stacking` SKILL.md rules:
 * - Validates `img.width % count === 0` at load time.
 * - Symmetric rotation centres `(w - 1) * 0.5, (h - 1) * 0.5` with `Math.round` nearest sampling.
 * - Single 1px outer silhouette outline traced once after stacking all slices (never per-slice).
 * - Supports per-slice `xOffsets` (sway, lean, knockback) and `liftScale` (slice-bloom reveal).
 */

export interface StackAssetMeta {
  name: string;
  w: number;
  h: number;
  count: number;
  slices: string;
  emissive?: string;
}

export interface LoadedStack {
  name: string;
  w: number;
  h: number;
  count: number;
  /** Per-slice RGBA pixel arrays [count][w * h] packed as ABGR uint32 (little-endian canvas order). */
  slicePixels: Uint32Array[];
  /** Non-empty slice indices for fast skipping of empty layers. */
  nonEmpty: number[];
  /** Union ground-shadow footprint [w * h] (1 where any lower slice is solid). */
  footprint: Uint8Array;
}

export interface DrawStackOptions {
  /** Ground-contact X in art pixels (continuous float, snapped once at final blit). */
  x: number;
  /** Ground-contact Y in art pixels (continuous float, snapped once at final blit). */
  y: number;
  /** Rotation in radians (0 = front pointing +y / down). */
  turn: number;
  /** Vertical camera squash (default 0.72 for angled top-down). */
  squash?: number;
  /** Vertical lift per slice in art pixels (default 1.0). */
  spacing?: number;
  /** Extra uniform pixel zoom (1.0 default, e.g. 1.25 for heroes). */
  scale?: number;
  /** Draw single 1px dark outer outline around finished stack (default true). */
  outline?: boolean;
  /** Outline color ABGR uint32 (default #18181B). */
  outlineColor?: number;
  /** Draw projected soft ground shadow before slice 0 (default true). */
  shadow?: boolean;
  /** Per-slice horizontal sway/lean in art pixels (e.g. wind sway or dash lean). */
  swayAmp?: number;
  swayPhase?: number;
  swayWave?: number;
  /** Linear pitch lean along Z axis in art pixels (negative = lean left, positive = lean right). */
  leanX?: number;
  /** Vertical bounce/float lift in art pixels (above ground shadow). */
  floatZ?: number;
  /** Bottom-to-top entrance bloom progress [0..1] (1 = fully revealed). */
  reveal?: number;
  /** Hit flash mix [0..1] (blends pixels toward flashRgb). */
  flash?: number;
  flashRgb?: [number, number, number];
}

// Little-endian ABGR helper (Canvas ImageData Uint32Array layout on x86/ARM browsers)
export function packABGR(r: number, g: number, b: number, a = 255): number {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

const OUTLINE_INK = packABGR(24, 24, 27, 255);
const SHADOW_COL = packABGR(20, 24, 34, 92);

let manifestPromise: Promise<Record<string, StackAssetMeta>> | null = null;
const stackCache = new Map<string, Promise<LoadedStack>>();

export function loadStackManifest(): Promise<Record<string, StackAssetMeta>> {
  if (!manifestPromise) {
    manifestPromise = fetch("/sprites/stacked/manifest.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load sprite-stack manifest: ${res.status}`);
        return res.json() as Promise<Record<string, StackAssetMeta>>;
      })
      .catch((err) => {
        manifestPromise = null;
        throw err;
      });
  }
  return manifestPromise;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite sheet: ${src}`));
    img.src = src;
  });
}

export async function loadStack(name: string): Promise<LoadedStack> {
  const existing = stackCache.get(name);
  if (existing) return existing;

  const promise = (async () => {
    const manifest = await loadStackManifest();
    const meta = manifest[name];
    if (!meta) throw new Error(`Unknown sprite stack "${name}"`);

    const img = await loadImage(meta.slices);
    // SKILL.md rule: validate strip count at load time!
    if (img.width % meta.count !== 0 || img.width / meta.count !== meta.w || img.height !== meta.h) {
      throw new Error(
        `Slice strip mismatch for "${name}": got ${img.width}x${img.height}, expected ${meta.w * meta.count}x${meta.h}`,
      );
    }

    const off = document.createElement("canvas");
    off.width = img.width;
    off.height = img.height;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) throw new Error("2D context unavailable");
    octx.imageSmoothingEnabled = false;
    octx.drawImage(img, 0, 0);
    const full = octx.getImageData(0, 0, img.width, img.height);
    const full32 = new Uint32Array(full.data.buffer);

    const { w, h, count } = meta;
    const slicePixels: Uint32Array[] = [];
    const nonEmpty: number[] = [];
    const footprint = new Uint8Array(w * h);

    for (let z = 0; z < count; z++) {
      const sl = new Uint32Array(w * h);
      let hasAny = false;
      const xOff = z * w;
      for (let sy = 0; sy < h; sy++) {
        const srcRow = sy * img.width + xOff;
        const dstRow = sy * w;
        for (let sx = 0; sx < w; sx++) {
          const px = full32[srcRow + sx];
          if ((px >>> 24) >= 128) {
            sl[dstRow + sx] = px;
            hasAny = true;
            if (z < Math.max(8, Math.floor(count * 0.45))) {
              footprint[dstRow + sx] = 1;
            }
          }
        }
      }
      slicePixels.push(sl);
      if (hasAny) nonEmpty.push(z);
    }

    return { name, w, h, count, slicePixels, nonEmpty, footprint };
  })();

  stackCache.set(name, promise);
  return promise;
}

/** Reusable scratch buffer so 60fps rendering causes zero GC allocations per frame. */
export class StackScratch {
  buf = new Uint32Array(128 * 160);
  alpha = new Uint8Array(128 * 160);

  ensure(size: number): void {
    if (this.buf.length < size) {
      this.buf = new Uint32Array(size);
      this.alpha = new Uint8Array(size);
    }
  }
}

/**
 * Draw a sprite stack into a destination art-pixel Uint32Array buffer (`dstW` x `dstH`)
 * with symmetric rotation centers, single outer 1px outline, optional ground shadow & sway.
 */
export function blitStackToArtBuffer(
  dst: Uint32Array,
  dstW: number,
  dstH: number,
  stack: LoadedStack,
  opts: DrawStackOptions,
  scratch: StackScratch,
): void {
  const squash = opts.squash ?? 0.72;
  const spacing = opts.spacing ?? 1.0;
  const scale = opts.scale ?? 1.0;
  const outline = opts.outline ?? true;
  const outlineColor = opts.outlineColor ?? OUTLINE_INK;
  const shadow = opts.shadow ?? true;
  const swayAmp = opts.swayAmp ?? 0;
  const swayPhase = opts.swayPhase ?? 0;
  const swayWave = opts.swayWave ?? 0.14;
  const leanX = opts.leanX ?? 0;
  const floatZ = opts.floatZ ?? 0;
  const reveal = opts.reveal ?? 1;
  const flash = opts.flash ?? 0;
  const flashRgb = opts.flashRgb ?? [255, 255, 255];

  const { w, h, count, slicePixels, nonEmpty, footprint } = stack;
  const effW = w * scale;
  const effH = h * scale;
  const diag = Math.ceil(Math.hypot(effW, effH)) + 4;
  const padX = Math.ceil(Math.abs(swayAmp) + Math.abs(leanX)) + 4;
  const bw = diag + padX * 2;
  const liftTotal = Math.ceil(count * spacing * scale + Math.max(0, floatZ));
  const bh = Math.ceil(diag * squash) + liftTotal + 8;

  scratch.ensure(bw * bh);
  const buf = scratch.buf;
  const alpha = scratch.alpha;
  const totalPx = bw * bh;
  buf.fill(0, 0, totalPx);
  alpha.fill(0, 0, totalPx);

  // Symmetric center inside local scratch buffer
  const cxOut = (bw - 1) * 0.5;
  const cyGround = bh - 4 - diag * squash * 0.5;
  const cxIn = (w - 1) * 0.5;
  const cyIn = (h - 1) * 0.5;

  const cosA = Math.cos(-opts.turn);
  const sinA = Math.sin(-opts.turn);
  const invScale = 1 / scale;
  const invSquash = 1 / squash;

  // 1. Projected ground shadow (drawn directly into dst before stack so it blends softly)
  if (shadow) {
    const destX0 = Math.round(opts.x - cxOut) + 2;
    const destY0 = Math.round(opts.y - cyGround) + 2;
    const halfSpanX = Math.ceil(diag * 0.52);
    const halfSpanY = Math.ceil(diag * squash * 0.52);
    const yMin = Math.max(0, Math.floor(cyGround - halfSpanY));
    const yMax = Math.min(bh - 1, Math.ceil(cyGround + halfSpanY));
    const xMin = Math.max(0, Math.floor(cxOut - halfSpanX));
    const xMax = Math.min(bw - 1, Math.ceil(cxOut + halfSpanX));

    for (let ly = yMin; ly <= yMax; ly++) {
      const dyDst = destY0 + ly;
      if (dyDst < 0 || dyDst >= dstH) continue;
      const dyScaled = (ly - cyGround) * invSquash * invScale;
      const dstRow = dyDst * dstW;
      for (let lx = xMin; lx <= xMax; lx++) {
        const dxDst = destX0 + lx;
        if (dxDst < 0 || dxDst >= dstW) continue;
        // Bayer-style subtle checkerboard soft shadow edge on outer pixels
        const dxScaled = (lx - cxOut) * invScale;
        const sx = Math.round(cxIn + dxScaled * cosA - dyScaled * sinA);
        const sy = Math.round(cyIn + dxScaled * sinA + dyScaled * cosA);
        if (sx >= 0 && sx < w && sy >= 0 && sy < h && footprint[sy * w + sx]) {
          // Alpha blend dark shadow over dst pixel
          const bg = dst[dstRow + dxDst];
          const br = bg & 0xff;
          const bgG = (bg >>> 8) & 0xff;
          const bb = (bg >>> 16) & 0xff;
          const nr = (br * 165) >> 8;
          const ng = (bgG * 165) >> 8;
          const nb = (bb * 175) >> 8;
          dst[dstRow + dxDst] = (255 << 24) | (nb << 16) | (ng << 8) | nr;
        }
      }
    }
  }

  // 2. Stack slices bottom to top (z = 0 -> count - 1)
  const invMaxZ = count > 1 ? 1 / (count - 1) : 1;
  const bloomFrontier = reveal < 1 ? reveal * (count + 8) : count + 8;

  for (let i = 0; i < nonEmpty.length; i++) {
    const z = nonEmpty[i];
    let zLift = z * spacing * scale;
    if (reveal < 1) {
      const localReveal = Math.max(0, Math.min(1, (bloomFrontier - z) / 8));
      if (localReveal <= 0.01) continue;
      zLift *= localReveal;
    }

    const sl = slicePixels[z];
    const zNorm = z * invMaxZ;
    let sliceXOff = 0;
    if (swayAmp !== 0) {
      sliceXOff += Math.sin(swayPhase - z * swayWave) * swayAmp * (zNorm * zNorm);
    }
    if (leanX !== 0) {
      sliceXOff += (zNorm - 0.15) * leanX;
    }

    const sliceCx = cxOut + sliceXOff;
    const sliceCy = cyGround - zLift - floatZ;

    const halfX = Math.ceil(diag * 0.52);
    const halfY = Math.ceil(diag * squash * 0.52);
    const yMin = Math.max(1, Math.floor(sliceCy - halfY));
    const yMax = Math.min(bh - 2, Math.ceil(sliceCy + halfY));
    const xMin = Math.max(1, Math.floor(sliceCx - halfX));
    const xMax = Math.min(bw - 2, Math.ceil(sliceCx + halfX));

    for (let ly = yMin; ly <= yMax; ly++) {
      const dyScaled = (ly - sliceCy) * invSquash * invScale;
      const rowOff = ly * bw;
      for (let lx = xMin; lx <= xMax; lx++) {
        const dxScaled = (lx - sliceCx) * invScale;
        const sx = Math.round(cxIn + dxScaled * cosA - dyScaled * sinA);
        const sy = Math.round(cyIn + dxScaled * sinA + dyScaled * cosA);
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const px = sl[sy * w + sx];
          if (px !== 0) {
            buf[rowOff + lx] = px;
            alpha[rowOff + lx] = 1;
          }
        }
      }
    }
  }

  // 3. Optional hit-flash tint
  if (flash > 0.02) {
    const f = Math.min(1, flash);
    const invF = 1 - f;
    const fr = flashRgb[0] * f;
    const fg = flashRgb[1] * f;
    const fb = flashRgb[2] * f;
    for (let idx = 0; idx < totalPx; idx++) {
      if (alpha[idx]) {
        const c = buf[idx];
        const r = Math.min(255, Math.round((c & 0xff) * invF + fr));
        const g = Math.min(255, Math.round(((c >>> 8) & 0xff) * invF + fg));
        const b = Math.min(255, Math.round(((c >>> 16) & 0xff) * invF + fb));
        buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    }
  }

  // 4. Composite onto destination art-pixel buffer with ONE crisp 1px outer silhouette outline
  const destX0 = Math.round(opts.x - cxOut);
  const destY0 = Math.round(opts.y - cyGround);

  for (let ly = 0; ly < bh; ly++) {
    const dyDst = destY0 + ly;
    if (dyDst < 0 || dyDst >= dstH) continue;
    const srcRow = ly * bw;
    const dstRow = dyDst * dstW;
    for (let lx = 0; lx < bw; lx++) {
      const dxDst = destX0 + lx;
      if (dxDst < 0 || dxDst >= dstW) continue;
      const idx = srcRow + lx;
      if (alpha[idx]) {
        dst[dstRow + dxDst] = buf[idx];
      } else if (outline) {
        const hasNeighbor =
          (lx > 0 && alpha[idx - 1]) ||
          (lx < bw - 1 && alpha[idx + 1]) ||
          (ly > 0 && alpha[idx - bw]) ||
          (ly < bh - 1 && alpha[idx + bw]);
        if (hasNeighbor) {
          dst[dstRow + dxDst] = outlineColor;
        }
      }
    }
  }
}

export { SHADOW_COL };
