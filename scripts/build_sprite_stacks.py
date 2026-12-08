#!/usr/bin/env python3
"""Generate European sprite-stacking slice strips for EnglishPath Battle Arena.

Uses the installed `sprite-stacking` skill (`articulate.py` VoxelVolume + compute_normals)
to sculpt:
  - 4 European chibi heroes (knight, axe, assassin, mage)
  - 4 European skill VFX stacks (skill_knight, skill_axe, skill_assassin, skill_mage)
  - 13 European map landmark & living props across A1 Cotswolds, A2 London, B1 Oxford, B2 Citadel
  - 4 crisp 3/4 hero portrait PNGs + a visual verification contact sheet (`check_sheet.png`).

All strips follow SKILL.md conventions:
  - Front faces +y (down in top-down slice view), z=0 ground on left, roof on right
  - Symmetric bounding box (even W, L) with centered pivot
  - 3-tone hue-shifted directional shading, bevelled outer corners, emissive masks
  - Manifest JSON (`public/sprites/stacked/manifest.json`) for load-time strip validation.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SKILL_SCRIPTS = ROOT / ".agents" / "skills" / "sprite-stacking" / "scripts"
sys.path.insert(0, str(SKILL_SCRIPTS))

from articulate import MAT_CHROME, MAT_GLASS, MAT_MATTE, MAT_SATIN, VoxelVolume  # noqa: E402

OUT_DIR = ROOT / "public" / "sprites" / "stacked"
PORTRAIT_DIR = OUT_DIR / "portraits"
PREVIEW_PATH = (
    Path(r"C:\Users\ADMIN\.gemini\antigravity\brain\9d9042c7-4845-4b46-ab07-9224dd9f1cbf\scratch")
    / "sprite_stack_showcase.png"
)


# ---------------------------------------------------------------------------
# Color palettes (European Storybook 3-tone hue-shifted colors)
# ---------------------------------------------------------------------------
SKIN = (246, 206, 174)
SKIN_BLUSH = (238, 152, 142)
EYE_INK = (26, 28, 38)
EYE_WHITE = (252, 250, 246)

GOLD = (246, 198, 68)
GOLD_DARK = (196, 140, 36)
STEEL = (196, 206, 222)
STEEL_DARK = (116, 128, 148)
IRON = (86, 94, 112)
WOOD = (146, 96, 54)
WOOD_DARK = (96, 62, 34)
LEATHER = (122, 74, 44)
FUR = (232, 222, 202)
FUR_SHADOW = (182, 168, 146)

CRIMSON = (212, 48, 62)
CRIMSON_DARK = (148, 28, 42)
AZURE = (44, 118, 214)
AZURE_DARK = (26, 72, 148)
INDIGO = (54, 48, 128)
INDIGO_LIGHT = (98, 86, 186)
EMERALD = (44, 168, 112)
EMERALD_LIGHT = (102, 228, 158)
CYAN_GLOW = (94, 242, 255)
AMBER_GLOW = (255, 224, 102)
ORANGE_GLOW = (255, 138, 48)
VIOLET_GLOW = (196, 128, 255)
STONE = (186, 182, 172)
STONE_DARK = (132, 130, 126)
STONE_WARM = (218, 204, 176)
THATCH = (214, 172, 92)
THATCH_DARK = (168, 126, 56)
ROOF_SLATE = (74, 88, 114)
ROOF_RED = (184, 62, 54)
GRASS_TOP = (96, 184, 86)
LEAF_GREEN = (74, 164, 78)
LEAF_AUTUMN = (224, 128, 52)
OXFORD_SAND = (222, 196, 148)
COPPER_DOME = (88, 168, 148)
WHITE_CREAM = (248, 244, 232)


def add_sphere(
    v: VoxelVolume,
    cx: float,
    cy: float,
    cz: float,
    rx: float,
    ry: float,
    rz: float,
    col,
    *,
    emissive: bool = False,
    material: int = MAT_MATTE,
):
    xa = max(0, int(math.floor(cx - rx)))
    xb = min(v.W - 1, int(math.ceil(cx + rx)))
    ya = max(0, int(math.floor(cy - ry)))
    yb = min(v.L - 1, int(math.ceil(cy + ry)))
    za = max(0, int(math.floor(cz - rz)))
    zb = min(v.H - 1, int(math.ceil(cz + rz)))
    if xa > xb or ya > yb or za > zb:
        return
    zz, yy, xx = np.mgrid[za : zb + 1, ya : yb + 1, xa : xb + 1]
    d = ((xx - cx) / max(0.5, rx)) ** 2 + ((yy - cy) / max(0.5, ry)) ** 2 + ((zz - cz) / max(0.5, rz)) ** 2
    m = d <= 1.0
    v.occ[za : zb + 1, ya : yb + 1, xa : xb + 1][m] = True
    v.rgb[za : zb + 1, ya : yb + 1, xa : xb + 1][m] = col
    v.emi[za : zb + 1, ya : yb + 1, xa : xb + 1][m] = emissive
    v.mat[za : zb + 1, ya : yb + 1, xa : xb + 1][m] = material


def add_cone_z(
    v: VoxelVolume,
    cx: float,
    cy: float,
    z0: int,
    z1: int,
    r0: float,
    r1: float,
    col,
    *,
    emissive: bool = False,
    material: int = MAT_MATTE,
):
    span = max(1, z1 - z0)
    for z in range(z0, z1 + 1):
        t = (z - z0) / span
        r = r0 + (r1 - r0) * t
        if r >= 0.45:
            v.cyl_z(cx, cy, r, z, z, col, emissive=emissive, material=material)


def add_chibi_base(
    v: VoxelVolume,
    *,
    cx: float,
    cy: float,
    boot_col,
    leg_col,
    tunic_col,
    belt_col,
    cape_col=None,
    face_vis: bool = True,
):
    """Build a crisp chibi European hero body centered at (cx, cy), front facing +y."""
    # Boots (2 chunky feet, z=0..4)
    v.rrect_prism(cx - 5, cx - 1, cy - 2, cy + 4, 0, 4, 1.5, boot_col, material=MAT_MATTE)
    v.rrect_prism(cx + 1, cx + 5, cy - 2, cy + 4, 0, 4, 1.5, boot_col, material=MAT_MATTE)
    # Legs (z=4..8)
    v.cyl_z(cx - 3, cy, 2.1, 4, 8, leg_col)
    v.cyl_z(cx + 3, cy, 2.1, 4, 8, leg_col)
    # Torso / tunic (z=8..18)
    v.rrect_prism(cx - 6, cx + 6, cy - 4, cy + 4, 8, 18, 2.2, tunic_col, taper_top=1.0, material=MAT_SATIN)
    # Belt (z=10..12)
    v.rrect_prism(cx - 6.4, cx + 6.4, cy - 4.3, cy + 4.3, 10, 11, 2.2, belt_col, material=MAT_SATIN)
    v.box(cx - 1.5, cx + 1.5, cy + 3.8, cy + 4.8, 10, 12, GOLD, material=MAT_CHROME)
    # Cape behind (-y side)
    if cape_col is not None:
        for z in range(4, 18):
            spread = 5.5 + (18 - z) * 0.16
            y_back = cy - 4.4 - (18 - z) * 0.16
            v.box(cx - spread, cx + spread, y_back - 1.4, y_back + 0.5, z, z, cape_col)
    # Chibi Head (z=18..29)
    add_sphere(v, cx, cy, 23.5, 6.2, 5.6, 5.6, SKIN)
    if face_vis:
        # Expressive anime/chibi eyes on +y face
        for ex in (cx - 2.6, cx + 2.6):
            v.box(ex - 0.8, ex + 0.8, cy + 4.5, cy + 5.7, 22, 24, EYE_INK)
            v.set(ex - 0.4, cy + 5.7, 24, EYE_WHITE, emissive=True)
        # Soft blush cheeks
        v.box(cx - 4.6, cx - 3.6, cy + 4.3, cy + 5.1, 21, 21, SKIN_BLUSH)
        v.box(cx + 3.6, cx + 4.6, cy + 4.3, cy + 5.1, 21, 21, SKIN_BLUSH)


# ---------------------------------------------------------------------------
# 1. FOUR EUROPEAN HEROES (38 x 38 x 38)
# ---------------------------------------------------------------------------
def build_hero_knight() -> VoxelVolume:
    """Hiệp Sĩ Hoàng Gia — Plumed Sallet Helm, Royal Cross Surcoat, Kite Shield, Golden Excalibur."""
    v = VoxelVolume(38, 38, 38)
    cx, cy = 18.5, 18.5
    add_chibi_base(
        v, cx=cx, cy=cy,
        boot_col=STEEL_DARK, leg_col=STEEL, tunic_col=CRIMSON, belt_col=LEATHER, cape_col=CRIMSON_DARK, face_vis=True,
    )
    # Golden royal cross on chest (+y) & back
    v.box(cx - 0.8, cx + 0.8, cy + 3.6, cy + 4.6, 12, 17, GOLD, material=MAT_CHROME)
    v.box(cx - 3.2, cx + 3.2, cy + 3.6, cy + 4.6, 14, 15, GOLD, material=MAT_CHROME)
    # Armored shoulder pauldrons
    add_sphere(v, cx - 7.2, cy, 16.5, 2.8, 2.8, 2.6, STEEL, material=MAT_CHROME)
    add_sphere(v, cx + 7.2, cy, 16.5, 2.8, 2.8, 2.6, STEEL, material=MAT_CHROME)
    v.box(cx - 8.5, cx - 5.8, cy - 1.5, cy + 1.5, 16, 17, GOLD, material=MAT_CHROME)
    v.box(cx + 5.8, cx + 8.5, cy - 1.5, cy + 1.5, 16, 17, GOLD, material=MAT_CHROME)
    # Sallet steel helmet covering top & sides of head, open visor showing eyes
    add_sphere(v, cx, cy - 0.4, 25.0, 6.8, 6.4, 5.4, STEEL, material=MAT_CHROME)
    # Carve open face window on +y
    v.box(cx - 4.6, cx + 4.6, cy + 3.0, cy + 7.2, 20, 25, (0, 0, 0), fill=False)
    # Re-add face inside visor window
    add_sphere(v, cx, cy + 0.4, 23.0, 5.2, 4.9, 4.4, SKIN)
    for ex in (cx - 2.3, cx + 2.3):
        v.box(ex - 0.7, ex + 0.7, cy + 4.4, cy + 5.4, 22, 24, EYE_INK)
        v.set(ex - 0.3, cy + 5.4, 24, EYE_WHITE, emissive=True)
    # Golden brow crown trim
    v.rrect_prism(cx - 6.8, cx + 6.8, cy - 6.2, cy + 5.6, 25, 26, 3.0, GOLD, wall=1.6, material=MAT_CHROME)
    # Dramatic flowing crimson feather plume on top (z=29..36)
    v.tube((cx, cy + 1, 30), (cx, cy - 5, 35), 1.8, CRIMSON)
    v.tube((cx, cy - 5, 35), (cx, cy - 9, 31), 1.5, CRIMSON_DARK)
    v.box(cx - 1.2, cx + 1.2, cy - 0.5, cy + 2.0, 29, 31, GOLD, material=MAT_CHROME)
    # Left arm + Kite Shield (on -x side, forward)
    v.tube((cx - 7.5, cy, 15), (cx - 10.5, cy + 4.5, 13), 1.7, STEEL, material=MAT_SATIN)
    v.rrect_prism(cx - 13.5, cx - 10.5, cy + 1.5, cy + 9.5, 8, 19, 1.4, AZURE, taper_bottom=1.8, material=MAT_SATIN)
    v.rrect_prism(cx - 13.8, cx - 10.2, cy + 1.2, cy + 9.8, 8, 19, 1.4, GOLD, wall=1.2, taper_bottom=1.8, material=MAT_CHROME)
    v.box(cx - 14.0, cx - 12.8, cy + 4.8, cy + 6.2, 11, 17, GOLD, material=MAT_CHROME)
    # Right arm + Golden-hilted Excalibur Sword (on +x side, raised forward!)
    v.tube((cx + 7.5, cy, 15), (cx + 10.8, cy + 5.0, 14), 1.7, STEEL, material=MAT_SATIN)
    v.box(cx + 9.8, cx + 12.0, cy + 4.2, cy + 6.4, 11, 16, LEATHER)
    v.box(cx + 8.0, cx + 14.0, cy + 4.2, cy + 6.4, 16, 17, GOLD, material=MAT_CHROME)
    # Shining Excalibur blade rising diagonally forward
    v.tube((cx + 11.0, cy + 5.5, 18), (cx + 12.5, cy + 12.5, 33), 1.35, WHITE_CREAM, material=MAT_CHROME)
    v.tube((cx + 11.0, cy + 5.5, 19), (cx + 12.2, cy + 11.8, 31), 0.7, AMBER_GLOW, emissive=True)
    v.bevel_edges(1)
    v.shade_surface(warm_top=1.15, cool_shadow=0.76)
    return v


def build_hero_axe() -> VoxelVolume:
    """Chiến Binh Bắc Âu — Horned Viking Helm, Fur Mantle, Tartan Tunic, Celtic Double Axe."""
    v = VoxelVolume(38, 38, 38)
    cx, cy = 18.5, 18.5
    add_chibi_base(
        v, cx=cx, cy=cy,
        boot_col=LEATHER, leg_col=WOOD_DARK, tunic_col=EMERALD, belt_col=LEATHER, cape_col=CRIMSON_DARK, face_vis=True,
    )
    # Scottish tartan stripes across tunic
    v.engrave(cx - 6, cx + 6, cy - 4, cy + 4.5, 8, 17, CRIMSON, axis="x", step=4, width=1)
    v.engrave(cx - 6, cx + 6, cy - 4, cy + 4.5, 8, 17, GOLD_DARK, axis="z", step=4, width=1)
    # Thick Nordic Fur Mantle across shoulders (z=16..20)
    v.rrect_prism(cx - 9.0, cx + 9.0, cy - 5.5, cy + 5.2, 16, 19, 3.0, FUR)
    v.apply_patina(FUR_SHADOW, x0=cx - 9, x1=cx + 9, y0=cy - 6, y1=cy + 6, z0=16, z1=19, scale=0.45, threshold=0.58, seed=4)
    # Braided orange-brown Viking beard on +y chin
    v.box(cx - 4.2, cx + 4.2, cy + 4.2, cy + 6.2, 18, 21, (196, 112, 46))
    v.box(cx - 2.6, cx + 2.6, cy + 4.6, cy + 6.6, 16, 18, (168, 88, 34))
    # Iron Dome Viking Helmet (z=25..31) with nose guard & gold rim
    add_sphere(v, cx, cy, 26.2, 6.7, 6.2, 4.8, IRON, material=MAT_SATIN)
    v.box(cx - 5.0, cx + 5.0, cy + 2.5, cy + 7.2, 20, 25, (0, 0, 0), fill=False)
    add_sphere(v, cx, cy + 0.2, 23.2, 5.2, 4.8, 4.3, SKIN)
    for ex in (cx - 2.3, cx + 2.3):
        v.box(ex - 0.8, ex + 0.8, cy + 4.3, cy + 5.3, 22, 24, EYE_INK)
        v.set(ex - 0.3, cy + 5.3, 24, EYE_WHITE, emissive=True)
    v.box(cx - 0.8, cx + 0.8, cy + 4.8, cy + 6.0, 22, 26, IRON, material=MAT_CHROME)  # nasal guard
    v.rrect_prism(cx - 6.8, cx + 6.8, cy - 6.2, cy + 6.0, 25, 26, 3.0, GOLD, wall=1.5, material=MAT_CHROME)
    # Iconic Curved Viking Horns on left & right (2px+ thick so never blinks!)
    v.tube((cx - 6.5, cy, 27), (cx - 12.0, cy + 1.0, 30), 1.6, FUR)
    v.tube((cx - 12.0, cy + 1.0, 30), (cx - 11.0, cy + 2.5, 35.5), 1.25, WHITE_CREAM)
    v.tube((cx + 6.5, cy, 27), (cx + 12.0, cy + 1.0, 30), 1.6, FUR)
    v.tube((cx + 12.0, cy + 1.0, 30), (cx + 11.0, cy + 2.5, 35.5), 1.25, WHITE_CREAM)
    # Left arm + Round Nordic Wooden Shield with iron boss
    v.tube((cx - 7.8, cy, 15), (cx - 11.0, cy + 4.0, 13), 1.8, SKIN)
    v.cyl_x(cy + 4.8, 13.5, 5.0, cx - 13.5, cx - 11.2, WOOD)
    v.cyl_x(cy + 4.8, 13.5, 5.2, cx - 13.6, cx - 11.1, IRON, r_in=3.8, material=MAT_SATIN)
    v.cyl_x(cy + 4.8, 13.5, 1.8, cx - 14.3, cx - 13.0, GOLD, material=MAT_CHROME)
    # Right arm + Giant Celtic Double-Headed Battle Axe
    v.tube((cx + 7.8, cy, 15), (cx + 11.2, cy + 4.5, 14), 1.8, SKIN)
    v.tube((cx + 11.2, cy + 3.0, 6), (cx + 12.0, cy + 9.0, 31), 1.2, WOOD)
    # Double crescent axe blades (silver + glowing orange rune edge!)
    v.rrect_prism(cx + 10.6, cx + 13.2, cy + 2.0, cy + 15.0, 22, 30, 2.0, STEEL, material=MAT_CHROME)
    v.box(cx + 10.2, cx + 13.6, cy + 1.2, cy + 3.0, 23, 29, ORANGE_GLOW, emissive=True)
    v.box(cx + 10.2, cx + 13.6, cy + 14.0, cy + 15.8, 23, 29, ORANGE_GLOW, emissive=True)
    v.bevel_edges(1)
    v.shade_surface(warm_top=1.14, cool_shadow=0.75)
    return v


def build_hero_assassin() -> VoxelVolume:
    """Kiếm Sĩ Ngự Lâm (Musketeer) — Feathered Cavalier Hat, Azure Tabard, Golden Rapier."""
    v = VoxelVolume(38, 38, 38)
    cx, cy = 18.5, 18.5
    add_chibi_base(
        v, cx=cx, cy=cy,
        boot_col=LEATHER, leg_col=WHITE_CREAM, tunic_col=AZURE, belt_col=GOLD_DARK, cape_col=AZURE_DARK, face_vis=True,
    )
    # White lace collar + golden fleur-de-lis crest on chest
    v.rrect_prism(cx - 5.5, cx + 5.5, cy - 3.5, cy + 4.8, 17, 18, 2.0, WHITE_CREAM)
    v.box(cx - 1.2, cx + 1.2, cy + 3.8, cy + 4.8, 12, 16, GOLD, material=MAT_CHROME)
    v.box(cx - 2.6, cx + 2.6, cy + 3.8, cy + 4.8, 13, 14, GOLD, material=MAT_CHROME)
    # Dark brown hair under hat
    add_sphere(v, cx, cy - 1.0, 24.0, 6.2, 5.6, 4.8, WOOD_DARK)
    v.box(cx - 4.8, cx + 4.8, cy + 2.2, cy + 7.0, 19, 25, (0, 0, 0), fill=False)
    add_sphere(v, cx, cy + 0.4, 23.0, 5.2, 4.9, 4.4, SKIN)
    for ex in (cx - 2.3, cx + 2.3):
        v.box(ex - 0.8, ex + 0.8, cy + 4.4, cy + 5.4, 22, 24, EYE_INK)
        v.set(ex - 0.3, cy + 5.4, 24, EYE_WHITE, emissive=True)
    # Wide-brimmed Cavalier Musketeer Hat (z=26..33)
    v.cyl_z(cx, cy, 10.6, 26, 27, AZURE_DARK, material=MAT_SATIN)
    v.cyl_z(cx, cy, 10.8, 27, 27, GOLD, r_in=9.2, material=MAT_CHROME)
    add_cone_z(v, cx, cy, 28, 33, 6.2, 4.8, AZURE_DARK, material=MAT_SATIN)
    v.cyl_z(cx, cy, 6.5, 28, 29, GOLD, r_in=5.2, material=MAT_CHROME)
    # Sweeping white & golden feather plume on left side of hat
    v.tube((cx - 5.8, cy + 1.0, 29), (cx - 11.5, cy - 3.5, 34), 1.6, WHITE_CREAM)
    v.tube((cx - 11.5, cy - 3.5, 34), (cx - 13.0, cy - 8.0, 31), 1.4, GOLD)
    # Left balancing arm
    v.tube((cx - 6.8, cy, 15), (cx - 10.5, cy - 2.5, 13), 1.6, AZURE)
    v.box(cx - 11.5, cx - 9.5, cy - 3.8, cy - 1.5, 12, 14, LEATHER)
    # Right arm + Golden-hilted European Rapier thrusting forward!
    v.tube((cx + 6.8, cy, 15), (cx + 10.2, cy + 5.5, 14), 1.6, AZURE)
    add_sphere(v, cx + 10.8, cy + 7.0, 14.5, 2.2, 2.2, 2.2, GOLD, material=MAT_CHROME)  # swept basket hilt
    v.tube((cx + 10.8, cy + 7.5, 15), (cx + 11.5, cy + 17.5, 21.5), 1.05, STEEL, material=MAT_CHROME)
    v.tube((cx + 11.2, cy + 13.0, 18.5), (cx + 11.6, cy + 17.8, 21.8), 0.75, CYAN_GLOW, emissive=True)
    v.bevel_edges(1)
    v.shade_surface(warm_top=1.15, cool_shadow=0.76)
    return v


def build_hero_mage() -> VoxelVolume:
    """Pháp Sư Oxford — Starry Indigo Wizard Hat, Oxford Robe, Glowing Astrolabe Staff."""
    v = VoxelVolume(38, 38, 38)
    cx, cy = 18.5, 18.5
    # Flowing wizard robe skirt (wider at bottom)
    add_cone_z(v, cx, cy, 0, 17, 7.6, 5.4, INDIGO, material=MAT_SATIN)
    # Golden hem & Oxford crimson-gold scarf
    v.cyl_z(cx, cy, 7.8, 1, 2, GOLD, r_in=6.2, material=MAT_CHROME)
    v.rrect_prism(cx - 5.8, cx + 5.8, cy - 4.4, cy + 4.8, 15, 17, 2.2, CRIMSON)
    v.box(cx - 1.8, cx + 1.8, cy + 4.0, cy + 5.6, 9, 16, GOLD)
    # Head + cute round Oxford glasses!
    add_sphere(v, cx, cy, 22.5, 5.8, 5.4, 5.2, SKIN)
    for ex in (cx - 2.3, cx + 2.3):
        v.box(ex - 0.8, ex + 0.8, cy + 4.3, cy + 5.4, 21, 23, EYE_INK)
        v.set(ex - 0.3, cy + 5.4, 23, EYE_WHITE, emissive=True)
        # Golden round spectacles
        v.box(ex - 1.6, ex + 1.6, cy + 5.1, cy + 5.7, 20, 24, GOLD, material=MAT_CHROME)
        v.box(ex - 0.9, ex + 0.9, cy + 5.0, cy + 5.8, 21, 23, EYE_INK)
        v.set(ex - 0.3, cy + 5.6, 23, EYE_WHITE, emissive=True)
    # Starry Pointed Wizard Hat (z=25..37, bent tip!)
    v.cyl_z(cx, cy, 10.4, 25, 26, INDIGO, material=MAT_SATIN)
    v.cyl_z(cx, cy, 10.6, 26, 26, GOLD, r_in=9.2, material=MAT_CHROME)
    for z in range(27, 37):
        t = (z - 27) / 9.0
        r = 6.2 * (1.0 - t * 0.78)
        tip_y = cy - t * t * 4.5
        v.cyl_z(cx, tip_y, max(1.1, r), z, z, INDIGO_LIGHT if z % 3 == 0 else INDIGO, material=MAT_SATIN)
    # Glowing golden stars on wizard hat
    v.box(cx - 3, cx - 2, cy + 3, cy + 4, 28, 29, AMBER_GLOW, emissive=True)
    v.box(cx + 2, cx + 3, cy + 2, cy + 3, 30, 31, AMBER_GLOW, emissive=True)
    # Left arm holding glowing spell tome
    v.tube((cx - 6.2, cy, 14), (cx - 10.2, cy + 4.0, 13), 1.7, INDIGO)
    v.rrect_prism(cx - 13.2, cx - 8.8, cy + 2.5, cy + 7.8, 12, 16, 1.0, CRIMSON)
    v.box(cx - 12.6, cx - 9.4, cy + 3.0, cy + 7.2, 15, 16, AMBER_GLOW, emissive=True)
    # Right arm + Glowing Oxford Astrolabe Staff
    v.tube((cx + 6.2, cy, 14), (cx + 10.5, cy + 4.5, 14), 1.7, INDIGO)
    v.cyl_z(cx + 11.2, cy + 5.2, 1.2, 2, 26, WOOD)
    # Golden astrolabe ring + luminous cyan crystal core!
    v.cyl_y(cx + 11.2, 30.0, 4.4, cy + 4.2, cy + 6.2, GOLD, r_in=2.9, material=MAT_CHROME)
    add_sphere(v, cx + 11.2, cy + 5.2, 30.0, 2.3, 2.3, 2.3, CYAN_GLOW, emissive=True, material=MAT_GLASS)
    v.bevel_edges(1)
    v.shade_surface(warm_top=1.15, cool_shadow=0.76)
    return v


# ---------------------------------------------------------------------------
# 2. FOUR SPRITE-STACKED SKILL VFX STRIPS (28 x 28 x 22)
# ---------------------------------------------------------------------------
def build_skill_knight() -> VoxelVolume:
    """Golden Excalibur Crescent Wave — razor-sharp sweeping holy slash arc."""
    v = VoxelVolume(32, 32, 24)
    cx, cy = 15.5, 15.5
    for z in range(4, 20):
        t = (z - 11.5) / 8.0
        r_out = 14.0 - (t * t) * 4.5
        thickness = 3.2 - abs(t) * 1.4
        r_in = r_out - max(1.4, thickness)
        for ang_deg in range(-68, 69, 3):
            a = math.radians(ang_deg)
            taper = 1.0 - (abs(ang_deg) / 72.0) ** 2
            if taper <= 0.15:
                continue
            r_local_in = r_out - max(1.1, (r_out - r_in) * taper)
            for rr in np.linspace(r_local_in, r_out, 5):
                x = cx + math.sin(a) * rr
                y = cy + math.cos(a) * rr - 3.0
                if rr > r_out - 0.9:
                    col = WHITE_CREAM
                elif rr > r_out - 2.0:
                    col = AMBER_GLOW
                else:
                    col = GOLD
                v.set(x, y, z, col, emissive=True)
    return v


def build_skill_axe() -> VoxelVolume:
    """Spinning Celtic Molten War-Axe Shockwave."""
    v = VoxelVolume(28, 28, 22)
    cx, cy = 13.5, 13.5
    v.cyl_z(cx, cy, 11.5, 7, 13, ORANGE_GLOW, r_in=7.8, emissive=True)
    v.cyl_z(cx, cy, 8.2, 8, 12, AMBER_GLOW, r_in=5.5, emissive=True)
    # 4 heavy spinning axe blades around ring
    for deg in (0, 90, 180, 270):
        a = math.radians(deg)
        px, py = cx + math.cos(a) * 8.5, cy + math.sin(a) * 8.5
        v.box(px - 2.6, px + 2.6, py - 2.6, py + 2.6, 5, 16, STEEL, material=MAT_CHROME)
        v.box(px - 1.6, px + 1.6, py - 1.6, py + 1.6, 7, 14, CRIMSON, emissive=True)
    return v


def build_skill_assassin() -> VoxelVolume:
    """Twin Azure-Violet Rapier Spiral Lances."""
    v = VoxelVolume(28, 28, 22)
    cx, cy = 13.5, 13.5
    for i in range(26):
        u = i / 25.0
        y = 2 + u * 23
        ang = u * math.pi * 2.2
        r = 4.6 * (1.0 - u * 0.65)
        v.box(cx + math.cos(ang) * r - 1.5, cx + math.cos(ang) * r + 1.5, y - 1.2, y + 1.2, 10 + math.sin(ang) * r - 1.5, 10 + math.sin(ang) * r + 1.5, CYAN_GLOW, emissive=True)
        v.box(cx - math.cos(ang) * r - 1.3, cx - math.cos(ang) * r + 1.3, y - 1.2, y + 1.2, 10 - math.sin(ang) * r - 1.3, 10 - math.sin(ang) * r + 1.3, VIOLET_GLOW, emissive=True)
    v.tube((cx, 3, 10), (cx, 25, 10), 1.6, WHITE_CREAM, emissive=True)
    return v


def build_skill_mage() -> VoxelVolume:
    """Oxford Arcane Starlight Comet + Glowing Astrolabe Ring & Star Spikes."""
    v = VoxelVolume(32, 32, 24)
    cx, cy = 15.5, 15.5
    add_sphere(v, cx, cy, 12.0, 5.2, 5.2, 5.0, VIOLET_GLOW, emissive=True)
    add_sphere(v, cx, cy, 12.0, 3.6, 3.6, 3.4, CYAN_GLOW, emissive=True)
    add_sphere(v, cx, cy, 12.0, 2.0, 2.0, 2.0, WHITE_CREAM, emissive=True)
    # 6-point glowing star crystal spikes
    v.tube((cx - 11, cy, 12), (cx + 11, cy, 12), 0.9, CYAN_GLOW, emissive=True)
    v.tube((cx, cy - 11, 12), (cx, cy + 11, 12), 0.9, CYAN_GLOW, emissive=True)
    v.tube((cx, cy, 3), (cx, cy, 21), 0.9, WHITE_CREAM, emissive=True)
    # Crisp tilted golden astrolabe ring
    for deg in range(0, 360, 6):
        a = math.radians(deg)
        x = cx + math.cos(a) * 11.2
        y = cy + math.sin(a) * 11.2
        z = 12.0 + math.sin(a) * 5.2
        v.box(x - 0.8, x + 0.8, y - 0.8, y + 0.8, z - 0.8, z + 0.8, AMBER_GLOW, emissive=True)
    return v


# ---------------------------------------------------------------------------
# 3. EUROPEAN MAP LANDMARKS & LIVING PROPS (A1 -> B2)
# ---------------------------------------------------------------------------
def build_cotswold_windmill() -> VoxelVolume:
    """A1: Cotswolds Stone Windmill Tower (blades spin separately!)."""
    v = VoxelVolume(36, 36, 44)
    cx, cy = 17.5, 17.5
    # Stone foundation & tapered cylindrical mill tower
    v.cyl_z(cx, cy, 11.8, 0, 4, STONE_DARK)
    add_cone_z(v, cx, cy, 5, 32, 10.6, 7.2, STONE_WARM)
    v.apply_patina(STONE, scale=0.35, threshold=0.62, seed=7)
    # Wooden arched door & warm glowing windows
    v.box(cx - 2.6, cx + 2.6, cy + 8.5, cy + 11.2, 2, 10, WOOD_DARK)
    v.box(cx - 2.0, cx + 2.0, cy + 7.2, cy + 9.4, 17, 21, AMBER_GLOW, emissive=True)
    v.box(cx - 2.0, cx + 2.0, cy - 9.4, cy - 7.2, 17, 21, AMBER_GLOW, emissive=True)
    # Conical thatched roof cap + gold finial
    add_cone_z(v, cx, cy, 32, 42, 8.6, 1.2, THATCH)
    v.apply_patina(THATCH_DARK, z0=32, z1=42, scale=0.42, threshold=0.58, seed=11)
    v.cyl_z(cx, cy, 1.4, 41, 43, GOLD, material=MAT_CHROME)
    v.bevel_edges(1)
    v.shade_surface()
    return v


def build_cotswold_cottage() -> VoxelVolume:
    """A1: English Cotswolds Half-Timbered Thatched Cottage."""
    v = VoxelVolume(38, 34, 34)
    cx, cy = 18.5, 16.5
    # Warm stone & cream plaster walls
    v.rrect_prism(5, 32, 6, 26, 0, 16, 1.6, STONE_WARM)
    # Half-timber wooden beams
    v.engrave(5, 32, 6, 26, 1, 15, WOOD_DARK, axis="x", step=7, width=2)
    v.box(5, 32, 5.6, 26.4, 15, 16, WOOD_DARK)
    # Door + glowing golden windows + flower boxes
    v.box(cx - 2.5, cx + 2.5, 25.0, 27.0, 1, 10, WOOD)
    for wx in (10.5, 26.5):
        v.box(wx - 2.2, wx + 2.2, 25.0, 26.8, 6, 11, AMBER_GLOW, emissive=True)
        v.box(wx - 2.6, wx + 2.6, 25.6, 27.6, 4, 6, WOOD_DARK)
        v.box(wx - 2.2, wx + 2.2, 26.0, 27.4, 6, 7, CRIMSON)
    # Pitched thatched roof (z=16..29)
    for z in range(16, 29):
        inset = (z - 16) * 0.72
        if 5 + inset < 27 - inset:
            v.box(4, 33, 5 + inset, 27 - inset, z, z, THATCH if z % 2 == 0 else THATCH_DARK)
    # Stone chimney on right side
    v.box(26, 30, 14, 18, 22, 33, STONE_DARK)
    v.box(25.5, 30.5, 13.5, 18.5, 32, 33, STONE)
    v.bevel_edges(1)
    v.shade_surface()
    return v


def build_european_oak() -> VoxelVolume:
    """A1/B2: Lush European Oak Tree with notched foliage tufts."""
    v = VoxelVolume(32, 32, 36)
    cx, cy = 15.5, 15.5
    v.cyl_z(cx, cy, 4.2, 0, 3, WOOD_DARK)
    v.cyl_z(cx, cy, 2.8, 3, 15, WOOD)
    v.foliage_tuft(cx, cy, 21, 10.5, 10.5, 7.5, LEAF_GREEN, seed=3)
    v.foliage_tuft(cx - 5, cy + 3, 24, 6.5, 6.5, 5.5, LEAF_GREEN, seed=9)
    v.foliage_tuft(cx + 5, cy - 2, 25, 6.5, 6.5, 5.5, (92, 186, 84), seed=15)
    v.foliage_tuft(cx, cy, 29, 6.0, 6.0, 4.8, (112, 202, 92), seed=21)
    v.shade_surface()
    return v


def build_autumn_tree() -> VoxelVolume:
    """A1: Golden-Orange Autumn European Maple Tree."""
    v = VoxelVolume(30, 30, 34)
    cx, cy = 14.5, 14.5
    v.cyl_z(cx, cy, 3.6, 0, 3, WOOD_DARK)
    v.cyl_z(cx, cy, 2.4, 3, 14, WOOD)
    v.foliage_tuft(cx, cy, 20, 9.8, 9.8, 7.0, LEAF_AUTUMN, seed=5)
    v.foliage_tuft(cx + 4, cy + 3, 24, 6.0, 6.0, 5.2, (238, 168, 62), seed=12)
    v.foliage_tuft(cx - 4, cy - 2, 26, 5.6, 5.6, 4.8, (214, 92, 46), seed=19)
    v.shade_surface()
    return v


def build_big_ben() -> VoxelVolume:
    """A2: Iconic London Big Ben (Elizabeth Tower) with glowing golden clock faces!"""
    v = VoxelVolume(30, 30, 52)
    cx, cy = 14.5, 14.5
    # Main Gothic sandstone shaft (z=0..28)
    v.rrect_prism(cx - 6.5, cx + 6.5, cy - 6.5, cy + 6.5, 0, 28, 1.0, OXFORD_SAND)
    v.engrave(cx - 6.5, cx + 6.5, cy - 6.5, cy + 6.5, 2, 26, STONE_DARK, axis="x", step=3, width=1)
    v.engrave(cx - 6.5, cx + 6.5, cy - 6.5, cy + 6.5, 2, 26, STONE_DARK, axis="y", step=3, width=1)
    # Clock chamber (z=28..37) slightly wider with 4 glowing gold-cream dials!
    v.rrect_prism(cx - 7.5, cx + 7.5, cy - 7.5, cy + 7.5, 28, 37, 1.2, GOLD_DARK, material=MAT_SATIN)
    # 4 Glowing circular clock faces on all 4 walls
    v.cyl_y(cx, 32.5, 3.6, cy + 6.5, cy + 7.8, AMBER_GLOW, emissive=True)
    v.cyl_y(cx, 32.5, 3.6, cy - 7.8, cy - 6.5, AMBER_GLOW, emissive=True)
    v.cyl_x(cy, 32.5, 3.6, cx + 6.5, cx + 7.8, AMBER_GLOW, emissive=True)
    v.cyl_x(cy, 32.5, 3.6, cx - 7.8, cx - 6.5, AMBER_GLOW, emissive=True)
    # Clock hands
    v.box(cx - 0.5, cx + 0.5, cy + 7.5, cy + 8.0, 32, 35, EYE_INK)
    v.box(cx, cx + 2.5, cy + 7.5, cy + 8.0, 32, 33, EYE_INK)
    # Dark slate Gothic spire (z=38..49) + golden finial
    for z in range(38, 49):
        t = (z - 38) / 10.0
        half = max(1.2, 6.8 * (1.0 - t * 0.85))
        v.box(cx - half, cx + half, cy - half, cy + half, z, z, ROOF_SLATE)
    v.cyl_z(cx, cy, 1.2, 48, 51, GOLD, material=MAT_CHROME)
    v.bevel_edges(1)
    v.shade_surface()
    return v


def build_london_phone_booth() -> VoxelVolume:
    """A2: Iconic British Red K6 Telephone Box."""
    v = VoxelVolume(22, 22, 30)
    cx, cy = 10.5, 10.5
    v.box(cx - 5.5, cx + 5.5, cy - 5.5, cy + 5.5, 0, 2, IRON)
    v.rrect_prism(cx - 4.8, cx + 4.8, cy - 4.8, cy + 4.8, 2, 24, 1.0, CRIMSON, material=MAT_SATIN)
    # Glowing glass panes with red grid mullions
    v.box(cx - 3.4, cx + 3.4, cy + 4.2, cy + 5.1, 6, 20, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    v.box(cx - 3.4, cx + 3.4, cy - 5.1, cy - 4.2, 6, 20, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    v.box(cx + 4.2, cx + 5.1, cy - 3.4, cy + 3.4, 6, 20, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    v.box(cx - 5.1, cx - 4.2, cy - 3.4, cy + 3.4, 6, 20, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    # Horizontal red window bars
    for mz in (10, 15):
        v.box(cx - 5.2, cx + 5.2, cy - 5.2, cy + 5.2, mz, mz, CRIMSON)
    # Domed K6 roof
    add_sphere(v, cx, cy, 24.5, 5.2, 5.2, 3.6, CRIMSON, material=MAT_SATIN)
    v.box(cx - 3.6, cx + 3.6, cy + 4.6, cy + 5.3, 21, 23, WHITE_CREAM)
    v.shade_surface()
    return v


def build_thames_boat() -> VoxelVolume:
    """A2: London Thames Sightseeing Cruiser (front faces +y)."""
    v = VoxelVolume(24, 34, 18)
    cx, cy = 11.5, 16.5
    # Streamlined hull (navy + cream trim)
    v.rrect_prism(cx - 5.5, cx + 5.5, 4, 29, 0, 6, 4.2, AZURE_DARK, taper_bottom=2.2, material=MAT_SATIN)
    v.rrect_prism(cx - 5.8, cx + 5.8, 4, 29, 6, 7, 4.2, CRIMSON)
    # White passenger cabin with glowing panoramic windows
    v.rrect_prism(cx - 4.5, cx + 4.5, 8, 24, 7, 13, 2.2, WHITE_CREAM)
    v.box(cx - 4.8, cx + 4.8, 10, 22, 9, 11, CYAN_GLOW, emissive=True, material=MAT_GLASS)
    v.box(cx - 3.6, cx + 3.6, 23.4, 24.6, 9, 11, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    # Upper deck & funnel
    v.cyl_z(cx, 12, 2.0, 13, 17, CRIMSON)
    v.cyl_z(cx, 12, 2.1, 16, 17, GOLD)
    v.bevel_edges(1)
    v.shade_surface()
    return v


def build_oxford_dome() -> VoxelVolume:
    """B1: Radcliffe Camera — Oxford University Baroque Library Dome."""
    v = VoxelVolume(40, 40, 44)
    cx, cy = 19.5, 19.5
    # Circular limestone drum + classical colonnade pillars
    v.cyl_z(cx, cy, 15.0, 0, 4, STONE_DARK)
    v.cyl_z(cx, cy, 13.5, 4, 20, OXFORD_SAND)
    # Glowing arched library windows around drum
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        wx, wy = cx + math.cos(a) * 13.2, cy + math.sin(a) * 13.2
        v.box(wx - 1.5, wx + 1.5, wy - 1.5, wy + 1.5, 8, 16, AMBER_GLOW, emissive=True)
    # White stone balustrade ring
    v.cyl_z(cx, cy, 14.8, 20, 22, WHITE_CREAM)
    # Iconic Oxidized Copper Baroque Dome (z=22..37)
    add_sphere(v, cx, cy, 22.0, 12.6, 12.6, 14.5, COPPER_DOME, material=MAT_SATIN)
    # Lantern cupola on top (z=36..43)
    v.cyl_z(cx, cy, 3.6, 35, 39, WHITE_CREAM)
    v.cyl_z(cx, cy, 2.6, 36, 38, AMBER_GLOW, emissive=True)
    add_cone_z(v, cx, cy, 39, 43, 3.8, 0.8, GOLD, material=MAT_CHROME)
    v.shade_surface()
    return v


def build_spellbook() -> VoxelVolume:
    """B1: Hovering Ancient Oxford Grimoire Spellbook (open wings!)."""
    v = VoxelVolume(26, 22, 16)
    cx, cy = 12.5, 10.5
    # Spine
    v.box(cx - 1.5, cx + 1.5, 4, 17, 2, 5, GOLD_DARK, material=MAT_CHROME)
    # Left & right open covers + glowing golden pages
    for dx in range(1, 10):
        lift = int(round(dx * 0.45))
        v.box(cx - dx - 1, cx - dx, 4, 17, 3 + lift, 4 + lift, CRIMSON)
        v.box(cx + dx, cx + dx + 1, 4, 17, 3 + lift, 4 + lift, CRIMSON)
        if dx <= 8:
            v.box(cx - dx - 0.5, cx - dx + 0.5, 5, 16, 5 + lift, 6 + lift, WHITE_CREAM)
            v.box(cx + dx - 0.5, cx + dx + 0.5, 5, 16, 5 + lift, 6 + lift, WHITE_CREAM)
    # Glowing arcane runes hovering above open pages
    v.box(cx - 4, cx + 4, 8, 13, 10, 12, AMBER_GLOW, emissive=True)
    v.shade_surface()
    return v


def build_chandelier() -> VoxelVolume:
    """B1: Ornate Golden Oxford Library Chandelier."""
    v = VoxelVolume(24, 24, 20)
    cx, cy = 11.5, 11.5
    v.cyl_z(cx, cy, 1.3, 4, 19, GOLD_DARK, material=MAT_CHROME)
    v.cyl_z(cx, cy, 8.2, 5, 7, GOLD, r_in=6.2, material=MAT_CHROME)
    for deg in (0, 60, 120, 180, 240, 300):
        a = math.radians(deg)
        x, y = cx + math.cos(a) * 7.2, cy + math.sin(a) * 7.2
        v.box(x - 1.0, x + 1.0, y - 1.0, y + 1.0, 7, 10, WHITE_CREAM)
        v.box(x - 1.2, x + 1.2, y - 1.2, y + 1.2, 11, 13, AMBER_GLOW, emissive=True)
    v.shade_surface()
    return v


def build_citadel_tower() -> VoxelVolume:
    """B2: Grand European Royal Citadel Spire & Battlements."""
    v = VoxelVolume(34, 34, 50)
    cx, cy = 16.5, 16.5
    v.cyl_z(cx, cy, 11.5, 0, 5, STONE_DARK)
    v.cyl_z(cx, cy, 9.8, 5, 29, STONE)
    v.apply_patina(STONE_DARK, z0=5, z1=29, scale=0.38, threshold=0.62, seed=29)
    # Glowing arched gothic windows
    for deg in (0, 90, 180, 270):
        a = math.radians(deg)
        wx, wy = cx + math.cos(a) * 9.5, cy + math.sin(a) * 9.5
        v.box(wx - 1.4, wx + 1.4, wy - 1.4, wy + 1.4, 14, 21, CYAN_GLOW, emissive=True)
    # Crenellated battlement crown (z=29..34)
    v.cyl_z(cx, cy, 11.2, 29, 32, STONE_WARM)
    for deg in range(0, 360, 45):
        a = math.radians(deg)
        bx, by = cx + math.cos(a) * 10.2, cy + math.sin(a) * 10.2
        v.box(bx - 1.8, bx + 1.8, by - 1.8, by + 1.8, 32, 34, STONE_WARM)
    # Royal Sapphire-Blue Spire Roof (z=33..47) + Golden Flagpole
    add_cone_z(v, cx, cy, 33, 47, 9.6, 1.2, AZURE_DARK, material=MAT_SATIN)
    v.cyl_z(cx, cy, 1.2, 46, 49, GOLD, material=MAT_CHROME)
    v.shade_surface()
    return v


def build_crystal_pylon() -> VoxelVolume:
    """B2: Levitating European Arcane Crystal Rune Pylon."""
    v = VoxelVolume(22, 22, 30)
    cx, cy = 10.5, 10.5
    v.cyl_z(cx, cy, 6.2, 0, 4, STONE_DARK)
    v.cyl_z(cx, cy, 5.2, 4, 6, GOLD, material=MAT_CHROME)
    # Floating double-pyramid glowing crystal (z=9..27)
    add_cone_z(v, cx, cy, 9, 18, 1.2, 5.6, CYAN_GLOW, emissive=True, material=MAT_GLASS)
    add_cone_z(v, cx, cy, 18, 27, 5.6, 1.0, VIOLET_GLOW, emissive=True, material=MAT_GLASS)
    v.cyl_z(cx, cy, 7.6, 17, 18, GOLD, r_in=6.2, material=MAT_CHROME)
    v.shade_surface()
    return v


def build_victorian_lamp() -> VoxelVolume:
    """A1/A2: Classic European Victorian Cast-Iron Street Lantern."""
    v = VoxelVolume(16, 16, 30)
    cx, cy = 7.5, 7.5
    v.cyl_z(cx, cy, 3.2, 0, 3, IRON)
    v.cyl_z(cx, cy, 1.4, 3, 21, IRON, material=MAT_SATIN)
    v.rrect_prism(cx - 3.0, cx + 3.0, cy - 3.0, cy + 3.0, 21, 26, 1.0, AMBER_GLOW, emissive=True, material=MAT_GLASS)
    add_cone_z(v, cx, cy, 26, 29, 3.8, 0.8, IRON, material=MAT_SATIN)
    v.shade_surface()
    return v


# ---------------------------------------------------------------------------
# Export & visual software sprite-stacking renderer (for check sheet & portraits)
# ---------------------------------------------------------------------------
def save_stack(v: VoxelVolume, name: str) -> dict:
    """Save horizontal slice strip (exact full volume dimensions so centers stay symmetric)."""
    rgba = v.to_rgba_volume()  # (H, L, W, 4)
    strip = np.concatenate(list(rgba), axis=1)
    slices_file = f"{name}_slices.png"
    Image.fromarray(strip).save(OUT_DIR / slices_file)

    meta = {
        "name": name,
        "w": v.W,
        "h": v.L,
        "count": v.H,
        "slices": f"/sprites/stacked/{slices_file}",
    }
    if (v.occ & v.emi).any():
        emi = v.to_emissive_volume()
        estrip = np.concatenate(list(emi), axis=1)
        emi_file = f"{name}_emissive.png"
        Image.fromarray(estrip).save(OUT_DIR / emi_file)
        meta["emissive"] = f"/sprites/stacked/{emi_file}"
    return meta


def render_stack_preview(
    v: VoxelVolume,
    turn_deg: float,
    squash: float = 0.72,
    spacing: float = 1.0,
    scale: int = 3,
    outline: bool = True,
) -> Image.Image:
    """Exact SKILL.md software rasterizer: symmetric (w-1)*0.5 center, 1px outer outline, nearest blit."""
    rgba = v.to_rgba_volume()
    H, L, W, _ = rgba.shape
    diag = int(math.ceil(math.hypot(W, L))) + 6
    canvas_w = diag + 4
    canvas_h = int(math.ceil(diag * squash + H * spacing)) + 8
    buf = np.zeros((canvas_h, canvas_w, 4), dtype=np.uint8)

    cx_out = (canvas_w - 1) * 0.5
    cy_base = canvas_h - 4 - (diag * squash * 0.5)
    cx_in = (W - 1) * 0.5
    cy_in = (L - 1) * 0.5
    rad = math.radians(turn_deg)
    cos_a, sin_a = math.cos(-rad), math.sin(-rad)

    ys_out, xs_out = np.mgrid[0:canvas_h, 0:canvas_w].astype(np.float32)
    dx_all = xs_out - cx_out

    for z in range(H):
        sl = rgba[z]
        if not (sl[..., 3] > 0).any():
            continue
        dy_all = (ys_out - (cy_base - z * spacing)) / squash
        sx = np.rint(cx_in + dx_all * cos_a - dy_all * sin_a).astype(np.int32)
        sy = np.rint(cy_in + dx_all * sin_a + dy_all * cos_a).astype(np.int32)
        in_b = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < L)
        sampled_a = np.zeros((canvas_h, canvas_w), dtype=bool)
        sampled_a[in_b] = sl[sy[in_b], sx[in_b], 3] >= 128
        buf[sampled_a] = sl[sy[sampled_a], sx[sampled_a]]

    if outline:
        alpha = buf[..., 3] >= 128
        p = np.pad(alpha, 1, mode="constant", constant_values=False)
        dil = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        edge = dil & ~alpha
        buf[edge] = (24, 24, 27, 255)

    # Tight crop with 2px margin
    ys, xs = np.nonzero(buf[..., 3] >= 128)
    if len(ys) > 0:
        x0, x1 = max(0, int(xs.min()) - 2), min(canvas_w, int(xs.max()) + 3)
        y0, y1 = max(0, int(ys.min()) - 2), min(canvas_h, int(ys.max()) + 3)
        buf = buf[y0:y1, x0:x1]

    im = Image.fromarray(buf)
    if scale > 1:
        im = im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)
    return im


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PORTRAIT_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)

    builders = {
        # 4 European Heroes
        "hero_knight": build_hero_knight,
        "hero_axe": build_hero_axe,
        "hero_assassin": build_hero_assassin,
        "hero_mage": build_hero_mage,
        # 4 European Skill VFX
        "skill_knight": build_skill_knight,
        "skill_axe": build_skill_axe,
        "skill_assassin": build_skill_assassin,
        "skill_mage": build_skill_mage,
        # European Map Props (A1..B2)
        "prop_windmill": build_cotswold_windmill,
        "prop_cottage": build_cotswold_cottage,
        "prop_oak": build_european_oak,
        "prop_autumn_tree": build_autumn_tree,
        "prop_big_ben": build_big_ben,
        "prop_phone_booth": build_london_phone_booth,
        "prop_thames_boat": build_thames_boat,
        "prop_oxford_dome": build_oxford_dome,
        "prop_spellbook": build_spellbook,
        "prop_chandelier": build_chandelier,
        "prop_citadel_tower": build_citadel_tower,
        "prop_crystal_pylon": build_crystal_pylon,
        "prop_lamp": build_victorian_lamp,
    }

    manifest: dict[str, dict] = {}
    volumes: dict[str, VoxelVolume] = {}
    for name, fn in builders.items():
        vol = fn()
        volumes[name] = vol
        manifest[name] = save_stack(vol, name)
        print(f"Exported {name:20s}: {vol.W}x{vol.L} x {vol.H} slices ({int(vol.occ.sum())} voxels)")

    # Save crisp 3/4 portrait PNGs for Hero Lobby cards (square 192x192 centered)
    for hero_key in ("knight", "axe", "assassin", "mage"):
        vol = volumes[f"hero_{hero_key}"]
        im = render_stack_preview(vol, turn_deg=-28, squash=0.72, spacing=1.0, scale=3, outline=True)
        sq = Image.new("RGBA", (192, 192), (0, 0, 0, 0))
        im.thumbnail((176, 176), Image.Resampling.NEAREST)
        sq.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2), im)
        sq.save(PORTRAIT_DIR / f"{hero_key}.png")

    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Build visual verification contact sheet (SKILL.md: never ship a stack without inspecting!)
    sheet = Image.new("RGBA", (1400, 1080), (245, 240, 228, 255))
    draw = ImageDraw.Draw(sheet)

    # Row 1: 4 Heroes x 3 angles (-30, +35, +150)
    draw.text((24, 14), "EUROPEAN SPRITE-STACKED HEROES (3 ANGLES EACH)", fill=(24, 24, 27, 255))
    for i, hk in enumerate(("knight", "axe", "assassin", "mage")):
        bx = 24 + i * 340
        draw.rectangle([bx, 38, bx + 324, 290], fill=(255, 252, 244, 255), outline=(24, 24, 27, 255), width=2)
        draw.text((bx + 10, 44), hk.upper(), fill=(24, 24, 27, 255))
        for j, ang in enumerate((-30, 35, 155)):
            im = render_stack_preview(volumes[f"hero_{hk}"], turn_deg=ang, squash=0.72, spacing=1.0, scale=2)
            px = bx + 12 + j * 102 + (96 - im.width) // 2
            py = 68 + (210 - im.height) // 2
            sheet.paste(im, (px, py), im)

    # Row 2: 4 Skill VFX on dark contrast backdrop
    draw.text((24, 306), "EUROPEAN SPRITE-STACKED SKILL VFX", fill=(24, 24, 27, 255))
    for i, sk in enumerate(("skill_knight", "skill_axe", "skill_assassin", "skill_mage")):
        bx = 24 + i * 340
        draw.rectangle([bx, 330, bx + 324, 520], fill=(26, 28, 42, 255), outline=(24, 24, 27, 255), width=2)
        draw.text((bx + 10, 336), sk.upper(), fill=(250, 245, 232, 255))
        for j, ang in enumerate((-25, 45)):
            im = render_stack_preview(volumes[sk], turn_deg=ang, squash=0.72, spacing=1.0, scale=2, outline=False)
            px = bx + 26 + j * 140 + (120 - im.width) // 2
            py = 360 + (145 - im.height) // 2
            sheet.paste(im, (px, py), im)

    # Row 3 & 4: European Map Props
    draw.text((24, 536), "EUROPEAN MAP LANDMARKS & PROPS (A1 COTSWOLDS / A2 LONDON / B1 OXFORD / B2 CITADEL)", fill=(24, 24, 27, 255))
    props = [
        "prop_windmill", "prop_cottage", "prop_oak", "prop_autumn_tree", "prop_lamp",
        "prop_big_ben", "prop_phone_booth", "prop_thames_boat", "prop_oxford_dome",
        "prop_spellbook", "prop_chandelier", "prop_citadel_tower", "prop_crystal_pylon",
    ]
    for idx, pk in enumerate(props):
        row = idx // 7
        col = idx % 7
        bx = 24 + col * 194
        by = 560 + row * 250
        draw.rectangle([bx, by, bx + 184, by + 236], fill=(255, 252, 244, 255), outline=(24, 24, 27, 255), width=2)
        draw.text((bx + 8, by + 6), pk.replace("prop_", ""), fill=(24, 24, 27, 255))
        im = render_stack_preview(volumes[pk], turn_deg=-26, squash=0.72, spacing=1.0, scale=2)
        im.thumbnail((168, 196), Image.Resampling.NEAREST)
        sheet.paste(im, (bx + (184 - im.width) // 2, by + 28 + (200 - im.height) // 2), im)

    sheet.save(PREVIEW_PATH)
    print(f"Saved showcase check sheet to {PREVIEW_PATH}")


if __name__ == "__main__":
    main()
