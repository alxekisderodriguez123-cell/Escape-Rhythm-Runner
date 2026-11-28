import type { BiomePalette, WorldSectionId } from './types';

export const PIXEL_SCALE = 3;

export type WorldAssetKey =
  | 'far_home'
  | 'far_crystal'
  | 'far_dream'
  | 'far_fire'
  | 'far_tunnel'
  | 'far_exit'
  | 'mid_home'
  | 'mid_collapse'
  | 'mid_crystal'
  | 'mid_dream'
  | 'mid_fire'
  | 'mid_tunnel'
  | 'mid_exit'
  | 'fg_roots'
  | 'fg_crystals'
  | 'fg_tunnel'
  | 'floor_tiles'
  | 'ceiling_tiles'
  | 'bridges_atlas'
  | 'home_hollow'
  | 'ruin_pillar'
  | 'crystals_atlas'
  | 'mushrooms_atlas'
  | 'giant_roots'
  | 'boulders_atlas'
  | 'hazards_atlas';

const ASSET_PATHS: Record<WorldAssetKey, string> = {
  far_home: '/assets/world1/bg_far/far_home.png',
  far_crystal: '/assets/world1/bg_far/far_crystal.png',
  far_dream: '/assets/world1/bg_far/far_dream.png',
  far_fire: '/assets/world1/bg_far/far_fire.png',
  far_tunnel: '/assets/world1/bg_far/far_tunnel.png',
  far_exit: '/assets/world1/bg_far/far_exit.png',

  mid_home: '/assets/world1/bg_mid/mid_home.png',
  mid_collapse: '/assets/world1/bg_mid/mid_collapse.png',
  mid_crystal: '/assets/world1/bg_mid/mid_crystal.png',
  mid_dream: '/assets/world1/bg_mid/mid_dream.png',
  mid_fire: '/assets/world1/bg_mid/mid_fire.png',
  mid_tunnel: '/assets/world1/bg_mid/mid_tunnel.png',
  mid_exit: '/assets/world1/bg_mid/mid_exit.png',

  fg_roots: '/assets/world1/foreground/fg_roots.png',
  fg_crystals: '/assets/world1/foreground/fg_crystals.png',
  fg_tunnel: '/assets/world1/foreground/fg_tunnel.png',

  floor_tiles: '/assets/world1/terrain/floor_tiles.png',
  ceiling_tiles: '/assets/world1/terrain/ceiling_tiles.png',
  bridges_atlas: '/assets/world1/terrain/bridges_atlas.png',

  home_hollow: '/assets/world1/props/home_hollow.png',
  ruin_pillar: '/assets/world1/props/ruin_pillar.png',
  crystals_atlas: '/assets/world1/props/crystals_atlas.png',
  mushrooms_atlas: '/assets/world1/props/mushrooms_atlas.png',
  giant_roots: '/assets/world1/props/giant_roots.png',
  boulders_atlas: '/assets/world1/props/boulders_atlas.png',

  hazards_atlas: '/assets/world1/hazards/hazards_atlas.png',
};

export interface LoadedAsset {
  image: HTMLImageElement;
  loaded: boolean;
}

export interface RegionLayerAssets {
  index: number;
  farKey: WorldAssetKey;
  midKey: WorldAssetKey;
  fgKey: WorldAssetKey;
}

const SECTION_INDEX_MAP: Record<WorldSectionId, number> = {
  HOME: 0,
  FIRST_COLLAPSE: 1,
  CRYSTAL_PASSAGES: 2,
  DREAM_CAVE: 3,
  BURNING_ROOTS: 4,
  COLLAPSING_TUNNEL: 5,
  FINAL_ESCAPE: 6,
};

const REGION_LAYERS: RegionLayerAssets[] = [
  { index: 0, farKey: 'far_home', midKey: 'mid_home', fgKey: 'fg_roots' },
  { index: 1, farKey: 'far_home', midKey: 'mid_collapse', fgKey: 'fg_roots' },
  { index: 2, farKey: 'far_crystal', midKey: 'mid_crystal', fgKey: 'fg_crystals' },
  { index: 3, farKey: 'far_dream', midKey: 'mid_dream', fgKey: 'fg_crystals' },
  { index: 4, farKey: 'far_fire', midKey: 'mid_fire', fgKey: 'fg_roots' },
  { index: 5, farKey: 'far_tunnel', midKey: 'mid_tunnel', fgKey: 'fg_tunnel' },
  { index: 6, farKey: 'far_exit', midKey: 'mid_exit', fgKey: 'fg_roots' },
];

export const ATLAS_RECTS = {
  bridges: {
    root_bridge: { sx: 0, sy: 1, sw: 128, sh: 14 },
    crystal_ledge: { sx: 0, sy: 17, sw: 128, sh: 12 },
    mushroom_cap: { sx: 0, sy: 33, sw: 128, sh: 14 },
    permeable: { sx: 0, sy: 49, sw: 128, sh: 11 },
    stone_block: { sx: 0, sy: 64, sw: 64, sh: 32 },
  },
  hazards: {
    spike_up: { sx: 2, sy: 0, sw: 13, sh: 16 },
    spike_down: { sx: 18, sy: 0, sw: 13, sh: 20 },
    magma_crack: { sx: 33, sy: 2, sw: 30, sh: 7 },
    fire_frames: [
      { sx: 0, sy: 36, sw: 32, sh: 20 },
      { sx: 32, sy: 36, sw: 32, sh: 20 },
      { sx: 64, sy: 36, sw: 32, sh: 20 },
      { sx: 96, sy: 36, sw: 32, sh: 20 },
    ],
  },
  boulders: [
    { sx: 5, sy: 6, sw: 23, sh: 22 },
    { sx: 38, sy: 5, sw: 22, sh: 23 },
  ],
  crystals: [
    { sx: 0, sy: 4, sw: 48, sh: 44 },
    { sx: 48, sy: 4, sw: 48, sh: 44 },
    { sx: 96, sy: 4, sw: 48, sh: 44 },
    { sx: 144, sy: 4, sw: 48, sh: 44 },
  ],
  mushrooms: [
    { sx: 0, sy: 12, sw: 64, sh: 49 },
    { sx: 64, sy: 12, sw: 64, sh: 49 },
    { sx: 128, sy: 12, sw: 64, sh: 49 },
  ],
  giantRoots: [
    { sx: 0, sy: 2, sw: 64, sh: 124 },
    { sx: 64, sy: 2, sw: 64, sh: 124 },
    { sx: 128, sy: 2, sw: 64, sh: 124 },
  ],
  ruinPillars: [
    { sx: 0, sy: 4, sw: 32, sh: 138 },
    { sx: 32, sy: 4, sw: 32, sh: 138 },
  ],
  homeHollow: { sx: 0, sy: 0, sw: 120, sh: 104 },
} as const;

export function snapPx(value: number): number {
  return Math.round(value / PIXEL_SCALE) * PIXEL_SCALE;
}

export function getSectionIndex(sectionId: WorldSectionId): number {
  return SECTION_INDEX_MAP[sectionId] ?? 0;
}

export function getRegionLayerAssets(index: number): RegionLayerAssets {
  const clamped = Math.max(0, Math.min(REGION_LAYERS.length - 1, index));
  return REGION_LAYERS[clamped];
}

export function sampleRegionTransition(
  biomes: BiomePalette[],
  worldX: number
): { currentIndex: number; nextIndex: number | null; blendT: number } {
  let idx = 0;
  for (let i = 0; i < biomes.length; i++) {
    if (worldX >= biomes[i].startX) {
      idx = i;
    }
  }
  const next = biomes[idx + 1];
  if (!next) {
    return { currentIndex: idx, nextIndex: null, blendT: 0 };
  }
  const blendZone = 1400;
  const distToNext = next.startX - worldX;
  const blendT = distToNext < blendZone ? Math.max(0, Math.min(1, 1 - distToNext / blendZone)) : 0;
  return { currentIndex: idx, nextIndex: idx + 1, blendT };
}

class WorldPixelAssetBank {
  private assets = new Map<WorldAssetKey, LoadedAsset>();
  private initialized = false;

  public preload(): void {
    if (this.initialized || typeof Image === 'undefined') return;
    this.initialized = true;

    (Object.keys(ASSET_PATHS) as WorldAssetKey[]).forEach((key) => {
      const img = new Image();
      const entry: LoadedAsset = { image: img, loaded: false };
      img.onload = () => {
        entry.loaded = true;
      };
      img.src = ASSET_PATHS[key];
      this.assets.set(key, entry);
    });
  }

  public getReadyImage(key: WorldAssetKey): HTMLImageElement | null {
    const entry = this.assets.get(key);
    if (!entry || !entry.loaded) return null;
    return entry.image;
  }

  public isCoreReady(): boolean {
    return Boolean(
      this.getReadyImage('floor_tiles') &&
        this.getReadyImage('bridges_atlas') &&
        this.getReadyImage('hazards_atlas')
    );
  }
}

export const worldAssets = new WorldPixelAssetBank();

/**
 * Tiles a seamless 480x240 backdrop/midground/foreground strip across [0, viewWidth]
 * at integer-aligned 3x pixel scale with imageSmoothingEnabled = false.
 */
export function drawTiledParallaxStrip(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scrollPx: number,
  viewWidth: number,
  viewHeight: number,
  alpha = 1
): void {
  if (alpha <= 0.005) return;
  const srcW = img.naturalWidth || img.width || 480;
  const srcH = img.naturalHeight || img.height || 240;
  const tileW = srcW * PIXEL_SCALE;
  const tileH = Math.max(viewHeight, srcH * PIXEL_SCALE);

  const wrappedOffset = ((Math.round(scrollPx) % tileW) + tileW) % tileW;
  const startX = -wrappedOffset;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (alpha < 0.999) {
    ctx.globalAlpha *= alpha;
  }
  for (let x = startX; x < viewWidth + tileW; x += tileW) {
    ctx.drawImage(img, 0, 0, srcW, srcH, Math.floor(x), 0, tileW, tileH);
  }
  ctx.restore();
}

/**
 * Tiles an atlas band horizontally across [destX, destX + destW], keeping source texture
 * phase locked to world coordinates so surfaces never swim as the camera moves.
 */
export function drawTiledAtlasHorizontal(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  scaleX = PIXEL_SCALE
): void {
  if (destW <= 0 || destH <= 0) return;
  const tileWorldW = sw * scaleX;
  const startX = Math.floor(destX);
  const endX = Math.ceil(destX + destW);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.beginPath();
  ctx.rect(startX, Math.floor(destY), endX - startX, Math.ceil(destH));
  ctx.clip();

  const firstTileX = Math.floor(startX / tileWorldW) * tileWorldW;
  for (let x = firstTileX; x < endX; x += tileWorldW) {
    ctx.drawImage(img, sx, sy, sw, sh, Math.floor(x), Math.floor(destY), tileWorldW, Math.ceil(destH));
  }
  ctx.restore();
}
