import type { BiomePalette, Platform } from './types';
import {
  ATLAS_RECTS,
  PIXEL_SCALE,
  drawTiledAtlasHorizontal,
  drawTiledParallaxStrip,
  getRegionLayerAssets,
  snapPx,
  worldAssets,
} from './worldAssets';

function hash1D(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Layer 1 (Far Cavern Depth, parallax 0.20x):
 * Pixel-art seamless subterranean vaults, monoliths, and distant atmospheric glow
 * crossfading smoothly across the 7 biomes of World 1.
 */
export function renderFarCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  biome: {
    current: BiomePalette;
    bgTop: string;
    bgBottom: string;
    farSilhouette: string;
    midRock: string;
    accentColor: string;
  },
  sampleX: number,
  regionTransition: { currentIndex: number; nextIndex: number | null; blendT: number }
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Solid base tone behind far strip
  ctx.fillStyle = biome.bgTop;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  const curLayer = getRegionLayerAssets(regionTransition.currentIndex);
  const curImg = worldAssets.getReadyImage(curLayer.farKey);
  const farScrollX = camX * 0.2;

  if (curImg) {
    drawTiledParallaxStrip(ctx, curImg, farScrollX, viewWidth, viewHeight, 1);
    if (regionTransition.nextIndex !== null && regionTransition.blendT > 0.01) {
      const nextLayer = getRegionLayerAssets(regionTransition.nextIndex);
      const nextImg = worldAssets.getReadyImage(nextLayer.farKey);
      if (nextImg && nextImg !== curImg) {
        drawTiledParallaxStrip(
          ctx,
          nextImg,
          farScrollX,
          viewWidth,
          viewHeight,
          regionTransition.blendT
        );
      }
    }
  } else {
    // Stepped pixel fallback while PNG preloads
    ctx.fillStyle = biome.bgBottom;
    ctx.fillRect(0, snapPx(viewHeight * 0.45), viewWidth, viewHeight);
    const span = 180;
    const startSpan = Math.floor(farScrollX / span) * span;
    ctx.fillStyle = biome.farSilhouette;
    for (let x = startSpan - span; x < farScrollX + viewWidth + span; x += span) {
      const sx = snapPx(x - farScrollX);
      const r = hash1D(Math.round(x / span));
      ctx.fillRect(sx, 0, span, snapPx(105 + r * 45));
      ctx.fillRect(sx, snapPx(430 + r * 45), span, viewHeight);
    }
  }

  // Subtle pixel-dithered floor underglow in burning sections
  if (sampleX > 25000 && sampleX < 66000) {
    ctx.fillStyle = 'rgba(234, 88, 12, 0.12)';
    ctx.fillRect(0, snapPx(viewHeight * 0.62), viewWidth, snapPx(viewHeight * 0.38));
  }

  ctx.restore();
}

/**
 * Layer 2 (Midground Cavern Architecture, parallax 0.52x):
 * Pixel-art root arches, cracked pillars, crystal vaults, luminous mushroom silhouettes,
 * and collapsed stone passages.
 */
export function renderMidCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  biome: {
    midRock: string;
    stoneFill: string;
    stoneEdge: string;
    accentColor: string;
  },
  regionTransition: { currentIndex: number; nextIndex: number | null; blendT: number }
): void {
  const midScrollX = camX * 0.52;
  const curLayer = getRegionLayerAssets(regionTransition.currentIndex);
  const curImg = worldAssets.getReadyImage(curLayer.midKey);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (curImg) {
    const curAlpha =
      regionTransition.nextIndex !== null && regionTransition.blendT > 0.01
        ? 1 - regionTransition.blendT * 0.65
        : 1;
    drawTiledParallaxStrip(ctx, curImg, midScrollX, viewWidth, viewHeight, curAlpha);

    if (regionTransition.nextIndex !== null && regionTransition.blendT > 0.01) {
      const nextLayer = getRegionLayerAssets(regionTransition.nextIndex);
      const nextImg = worldAssets.getReadyImage(nextLayer.midKey);
      if (nextImg && nextImg !== curImg) {
        drawTiledParallaxStrip(
          ctx,
          nextImg,
          midScrollX,
          viewWidth,
          viewHeight,
          regionTransition.blendT
        );
      }
    }
  } else {
    // Stepped pixel fallback while PNG preloads
    const span = 420;
    const startSpan = Math.floor(midScrollX / span) * span;
    ctx.fillStyle = biome.midRock;
    ctx.globalAlpha = 0.7;
    for (let x = startSpan - span; x < midScrollX + viewWidth + span; x += span) {
      const sx = snapPx(x - midScrollX);
      ctx.fillRect(sx, 0, 48, viewHeight);
      ctx.fillRect(sx + 48, 0, 72, 96);
    }
  }

  ctx.restore();
}

/**
 * Layer 4 (Foreground Framing Layer, parallax 1.34x):
 * Crisp dark pixel silhouettes strictly along top/bottom viewport edges
 * so the creature and obstacles stay 100% unobstructed.
 */
export function renderForegroundCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  sampleX: number,
  regionIndex: number
): void {
  const fgScrollX = camX * 1.34;
  const fgLayer = getRegionLayerAssets(regionIndex);
  const fgImg = worldAssets.getReadyImage(fgLayer.fgKey);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (fgImg) {
    drawTiledParallaxStrip(ctx, fgImg, fgScrollX, viewWidth, viewHeight, 0.92);
  } else {
    const span = 320;
    const startSpan = Math.floor(fgScrollX / span) * span;
    const isBurning = sampleX > 25000 && sampleX < 65000;
    ctx.fillStyle = isBurning ? '#160B09' : '#080709';
    for (let x = startSpan - span; x < fgScrollX + viewWidth + span; x += span) {
      const sx = snapPx(x - fgScrollX);
      ctx.fillRect(sx, 0, 140, 24);
      ctx.fillRect(sx + 80, viewHeight - 30, 180, 30);
    }
  }

  ctx.restore();
}

/**
 * Layer 3 (Main Playable Stage):
 * Renders World 1 platforms using crisp pixel-art tilesets while keeping
 * exact AABB collision boundaries 1:1 with physics.ts.
 */
export function renderSculptedPlatform(
  ctx: CanvasRenderingContext2D,
  plat: Platform,
  stoneFill: string,
  stoneEdge: string,
  accentColor: string,
  worldXSample: number,
  regionIndex: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (plat.surface === 'permeable') {
    const bridgesImg = worldAssets.getReadyImage('bridges_atlas');
    const bridgeRect =
      plat.kind === 'root_bridge'
        ? ATLAS_RECTS.bridges.root_bridge
        : plat.kind === 'crystal_ledge'
          ? ATLAS_RECTS.bridges.crystal_ledge
          : plat.kind === 'mushroom_cap'
            ? ATLAS_RECTS.bridges.mushroom_cap
            : ATLAS_RECTS.bridges.permeable;

    if (bridgesImg) {
      const renderHeight = Math.max(plat.height, bridgeRect.sh * 2);
      drawTiledAtlasHorizontal(
        ctx,
        bridgesImg,
        bridgeRect.sx,
        bridgeRect.sy,
        bridgeRect.sw,
        bridgeRect.sh,
        plat.x,
        plat.y,
        plat.width,
        renderHeight,
        2
      );
      // Crisp 3px pixel end-caps so floating bridges look anchored cleanly
      ctx.fillStyle = '#0D090A';
      ctx.fillRect(Math.floor(plat.x), Math.floor(plat.y), PIXEL_SCALE, Math.ceil(renderHeight - 3));
      ctx.fillRect(
        Math.ceil(plat.x + plat.width) - PIXEL_SCALE,
        Math.floor(plat.y),
        PIXEL_SCALE,
        Math.ceil(renderHeight - 3)
      );
    } else {
      ctx.fillStyle = '#4A2E1B';
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = accentColor;
      ctx.fillRect(plat.x, plat.y, plat.width, 4);
    }

    ctx.restore();
    return;
  }

  if (plat.kind === 'floor' || plat.kind === 'lower_platform') {
    const floorImg = worldAssets.getReadyImage('floor_tiles');
    if (floorImg) {
      const stripY = regionIndex * 40;
      const tileH = 40 * PIXEL_SCALE;
      ctx.save();
      ctx.beginPath();
      ctx.rect(Math.floor(plat.x), Math.floor(plat.y), Math.ceil(plat.width), Math.ceil(plat.height));
      ctx.clip();
      drawTiledAtlasHorizontal(
        ctx,
        floorImg,
        0,
        stripY,
        128,
        40,
        plat.x,
        plat.y,
        plat.width,
        tileH,
        PIXEL_SCALE
      );
      ctx.restore();

      // Pixel rim border on chasm cliffs & lower platforms
      ctx.fillStyle = '#0B090C';
      ctx.fillRect(Math.floor(plat.x), Math.floor(plat.y), PIXEL_SCALE, Math.ceil(plat.height));
      ctx.fillRect(
        Math.ceil(plat.x + plat.width) - PIXEL_SCALE,
        Math.floor(plat.y),
        PIXEL_SCALE,
        Math.ceil(plat.height)
      );
      if (plat.kind === 'lower_platform') {
        ctx.fillRect(
          Math.floor(plat.x),
          Math.ceil(plat.y + plat.height) - PIXEL_SCALE,
          Math.ceil(plat.width),
          PIXEL_SCALE
        );
      }
    } else {
      ctx.fillStyle = stoneFill;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = stoneEdge;
      ctx.fillRect(plat.x, plat.y, plat.width, 6);
    }
    ctx.restore();
    return;
  }

  if (plat.kind === 'ceiling') {
    const ceilImg = worldAssets.getReadyImage('ceiling_tiles');
    if (ceilImg) {
      // Bottom 24 texels * 3 = 72px exact ceiling height, placing rock crust strictly at y=72
      const stripY = regionIndex * 32 + 8;
      drawTiledAtlasHorizontal(
        ctx,
        ceilImg,
        0,
        stripY,
        128,
        24,
        plat.x,
        plat.y,
        plat.width,
        plat.height,
        PIXEL_SCALE
      );
      ctx.fillStyle = '#0B090C';
      ctx.fillRect(Math.floor(plat.x), Math.floor(plat.y), PIXEL_SCALE, Math.ceil(plat.height));
      ctx.fillRect(
        Math.ceil(plat.x + plat.width) - PIXEL_SCALE,
        Math.floor(plat.y),
        PIXEL_SCALE,
        Math.ceil(plat.height)
      );
    } else {
      ctx.fillStyle = stoneFill;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = stoneEdge;
      ctx.fillRect(plat.x, plat.y + plat.height - 6, plat.width, 6);
    }
    ctx.restore();
    return;
  }

  // Solid obstacle / wall blocks
  const bridgesImg = worldAssets.getReadyImage('bridges_atlas');
  if (bridgesImg) {
    const rect = ATLAS_RECTS.bridges.stone_block;
    const blockW = rect.sw * 2;
    const blockH = rect.sh * 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.floor(plat.x), Math.floor(plat.y), Math.ceil(plat.width), Math.ceil(plat.height));
    ctx.clip();
    for (let y = Math.floor(plat.y); y < plat.y + plat.height; y += blockH) {
      for (let x = Math.floor(plat.x); x < plat.x + plat.width; x += blockW) {
        ctx.drawImage(
          bridgesImg,
          rect.sx,
          rect.sy,
          rect.sw,
          rect.sh,
          x,
          y,
          blockW,
          blockH
        );
      }
    }
    ctx.restore();

    // Crisp 3px pixel outline + subtle biome highlight along collision edges
    ctx.fillStyle = '#0B090C';
    ctx.fillRect(Math.floor(plat.x), Math.floor(plat.y), Math.ceil(plat.width), PIXEL_SCALE);
    ctx.fillRect(
      Math.floor(plat.x),
      Math.ceil(plat.y + plat.height) - PIXEL_SCALE,
      Math.ceil(plat.width),
      PIXEL_SCALE
    );
    ctx.fillRect(Math.floor(plat.x), Math.floor(plat.y), PIXEL_SCALE, Math.ceil(plat.height));
    ctx.fillRect(
      Math.ceil(plat.x + plat.width) - PIXEL_SCALE,
      Math.floor(plat.y),
      PIXEL_SCALE,
      Math.ceil(plat.height)
    );

    ctx.fillStyle = stoneEdge;
    ctx.fillRect(
      Math.floor(plat.x) + PIXEL_SCALE,
      Math.floor(plat.y) + PIXEL_SCALE,
      Math.max(0, Math.ceil(plat.width) - PIXEL_SCALE * 2),
      PIXEL_SCALE
    );
    if (worldXSample > 25500 && worldXSample < 66000) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.fillRect(
        Math.floor(plat.x) + PIXEL_SCALE,
        Math.ceil(plat.y + plat.height) - PIXEL_SCALE * 2,
        Math.max(0, Math.ceil(plat.width) - PIXEL_SCALE * 2),
        PIXEL_SCALE
      );
    }
  } else {
    ctx.fillStyle = stoneFill;
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    ctx.fillStyle = stoneEdge;
    ctx.fillRect(plat.x, plat.y, plat.width, 4);
  }

  ctx.restore();
}
