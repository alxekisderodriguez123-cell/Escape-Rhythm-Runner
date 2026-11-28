import type { BiomePalette, Platform } from './types';
import {
  type BridgeStyleKey,
  drawTiledParallaxLayer,
  drawTiledWorldHorizontal,
  worldAssets,
} from './worldAssets';

/**
 * Layer 1 (Far Cavern Depth, parallax 0.18x):
 * Hand-drawn painterly cavern vaults, geological columns, distant arches, and glowing depths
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
  ctx.imageSmoothingEnabled = true;

  ctx.fillStyle = biome.bgTop;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  const farScrollX = camX * 0.18;
  const curStrip = worldAssets.farStrips[regionTransition.currentIndex];

  if (curStrip) {
    drawTiledParallaxLayer(ctx, curStrip, farScrollX, viewWidth, viewHeight, 1);
    if (regionTransition.nextIndex !== null && regionTransition.blendT > 0.01) {
      const nextStrip = worldAssets.farStrips[regionTransition.nextIndex];
      if (nextStrip && nextStrip !== curStrip) {
        drawTiledParallaxLayer(
          ctx,
          nextStrip,
          farScrollX,
          viewWidth,
          viewHeight,
          regionTransition.blendT
        );
      }
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, viewHeight);
    grad.addColorStop(0, biome.bgTop);
    grad.addColorStop(1, biome.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
  }

  // Subtle warm magma underglow across burning roots & collapsing tunnel
  if (sampleX > 25500 && sampleX < 66500) {
    const fireGlow = ctx.createLinearGradient(0, viewHeight * 0.56, 0, viewHeight);
    fireGlow.addColorStop(0, 'rgba(249, 115, 22, 0)');
    fireGlow.addColorStop(1, 'rgba(234, 88, 12, 0.16)');
    ctx.fillStyle = fireGlow;
    ctx.fillRect(0, viewHeight * 0.56, viewWidth, viewHeight * 0.44);
  }

  ctx.restore();
}

/**
 * Layer 2 (Midground Cavern Architecture, parallax 0.48x):
 * Hand-inked cavern arches, background roots, crystal clusters, giant glowing mushrooms,
 * charred trunks, and masonry ribs.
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
  const midScrollX = camX * 0.48;
  const curStrip = worldAssets.midStrips[regionTransition.currentIndex];

  ctx.save();
  ctx.imageSmoothingEnabled = true;

  if (curStrip) {
    const curAlpha =
      regionTransition.nextIndex !== null && regionTransition.blendT > 0.01
        ? 1 - regionTransition.blendT * 0.55
        : 1;
    drawTiledParallaxLayer(ctx, curStrip, midScrollX, viewWidth, viewHeight, curAlpha);

    if (regionTransition.nextIndex !== null && regionTransition.blendT > 0.01) {
      const nextStrip = worldAssets.midStrips[regionTransition.nextIndex];
      if (nextStrip && nextStrip !== curStrip) {
        drawTiledParallaxLayer(
          ctx,
          nextStrip,
          midScrollX,
          viewWidth,
          viewHeight,
          regionTransition.blendT
        );
      }
    }
  } else {
    ctx.fillStyle = biome.midRock;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 0, viewWidth, 90);
  }

  ctx.restore();
}

/**
 * Layer 4 (Foreground Framing Layer, parallax 1.32x):
 * Organic dark inked roots, crystal tips, and cavern rock framing strictly along
 * top (y <= 54) and bottom (y >= 662) viewport borders so gameplay remains unobstructed.
 */
export function renderForegroundCavernPlane(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewWidth: number,
  viewHeight: number,
  sampleX: number,
  regionIndex: number
): void {
  const fgScrollX = camX * 1.32;
  const key: 'roots' | 'crystals' | 'tunnel' | 'fire' =
    regionIndex <= 1
      ? 'roots'
      : regionIndex <= 3
        ? 'crystals'
        : regionIndex === 4
          ? 'fire'
          : 'tunnel';
  const fgStrip = worldAssets.fgStrips.get(key);

  ctx.save();
  ctx.imageSmoothingEnabled = true;

  if (fgStrip) {
    drawTiledParallaxLayer(ctx, fgStrip, fgScrollX, viewWidth, viewHeight, 0.94);
  } else {
    ctx.fillStyle = sampleX > 25500 && sampleX < 65000 ? '#140907' : '#090709';
    ctx.fillRect(0, 0, viewWidth, 26);
    ctx.fillRect(0, viewHeight - 30, viewWidth, 30);
  }

  ctx.restore();
}

/**
 * Layer 3 (Main Playable Stage):
 * Hand-drawn painterly terrain floors, ceilings, organic root/crystal/mushroom bridges,
 * and beveled masonry blocks aligned 1:1 with exact AABB collision boundaries.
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
  ctx.imageSmoothingEnabled = true;

  if (plat.surface === 'permeable') {
    const bridgeKey: BridgeStyleKey =
      plat.kind === 'root_bridge'
        ? 'root_bridge'
        : plat.kind === 'crystal_ledge'
          ? 'crystal_ledge'
          : plat.kind === 'mushroom_cap'
            ? 'mushroom_cap'
            : 'permeable';
    const bridgeStrip = worldAssets.bridgeStrips.get(bridgeKey);

    if (bridgeStrip) {
      const renderHeight = Math.max(plat.height, 26);
      drawTiledWorldHorizontal(ctx, bridgeStrip, plat.x, plat.y, plat.width, renderHeight);

      // Hand-inked rounded end caps anchoring floating platforms
      ctx.fillStyle = '#120C0A';
      ctx.beginPath();
      ctx.roundRect(plat.x - 1, plat.y, 6, renderHeight - 3, 3);
      ctx.roundRect(plat.x + plat.width - 5, plat.y, 6, renderHeight - 3, 3);
      ctx.fill();
    } else {
      ctx.fillStyle = '#4A2D1B';
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = accentColor;
      ctx.fillRect(plat.x, plat.y, plat.width, 4);
    }

    ctx.restore();
    return;
  }

  if (plat.kind === 'floor' || plat.kind === 'lower_platform') {
    const floorStrip = worldAssets.floorStrips[regionIndex] ?? worldAssets.floorStrips[0];
    if (floorStrip) {
      const drawH = Math.max(plat.height, floorStrip.height);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.width, plat.height, [4, 4, 0, 0]);
      ctx.clip();
      drawTiledWorldHorizontal(ctx, floorStrip, plat.x, plat.y, plat.width, drawH);
      ctx.restore();

      // Hand-inked cliff edges at gaps & lower platforms
      ctx.strokeStyle = '#100A08';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(plat.x + 1, plat.y + plat.height);
      ctx.lineTo(plat.x + 1, plat.y + 3);
      ctx.lineTo(plat.x + plat.width - 1, plat.y + 3);
      ctx.lineTo(plat.x + plat.width - 1, plat.y + plat.height);
      if (plat.kind === 'lower_platform') {
        ctx.lineTo(plat.x + 1, plat.y + plat.height);
      }
      ctx.stroke();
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
    const ceilStrip = worldAssets.ceilStrips[regionIndex] ?? worldAssets.ceilStrips[0];
    if (ceilStrip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plat.x, plat.y, plat.width, plat.height);
      ctx.clip();
      const offsetY = plat.y + plat.height - ceilStrip.height;
      drawTiledWorldHorizontal(ctx, ceilStrip, plat.x, offsetY, plat.width, ceilStrip.height);
      ctx.restore();

      ctx.strokeStyle = '#100A08';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(plat.x + 1, plat.y);
      ctx.lineTo(plat.x + 1, plat.y + plat.height - 1);
      ctx.lineTo(plat.x + plat.width - 1, plat.y + plat.height - 1);
      ctx.lineTo(plat.x + plat.width - 1, plat.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = stoneFill;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
      ctx.fillStyle = stoneEdge;
      ctx.fillRect(plat.x, plat.y + plat.height - 6, plat.width, 6);
    }

    ctx.restore();
    return;
  }

  // Solid walls & obstacle masonry blocks
  const tile = worldAssets.stoneBlockTile;
  if (tile) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 4);
    ctx.clip();
    const tw = tile.width;
    const th = tile.height;
    const startX = Math.floor(plat.x / tw) * tw;
    const startY = Math.floor(plat.y / th) * th;
    for (let y = startY; y < plat.y + plat.height; y += th) {
      for (let x = startX; x < plat.x + plat.width; x += tw) {
        ctx.drawImage(tile, x, y, tw, th);
      }
    }
    ctx.restore();

    // Crisp dark ink outline + directional top rim highlight
    ctx.strokeStyle = '#100A08';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(plat.x + 1, plat.y + 1, Math.max(2, plat.width - 2), Math.max(2, plat.height - 2), 4);
    ctx.stroke();

    ctx.strokeStyle = stoneEdge;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(plat.x + 5, plat.y + 3);
    ctx.lineTo(plat.x + plat.width - 5, plat.y + 3);
    ctx.stroke();

    if (worldXSample > 25500 && worldXSample < 66000) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plat.x + 5, plat.y + plat.height - 3);
      ctx.lineTo(plat.x + plat.width - 5, plat.y + plat.height - 3);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = stoneFill;
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
    ctx.fillStyle = stoneEdge;
    ctx.fillRect(plat.x, plat.y, plat.width, 4);
  }

  ctx.restore();
}
