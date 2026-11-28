import type { BiomePalette, WorldSectionId } from './types';

export type LayerSurface = HTMLCanvasElement;

export type BridgeStyleKey = 'root_bridge' | 'crystal_ledge' | 'mushroom_cap' | 'permeable';

const SECTION_INDEX_MAP: Record<WorldSectionId, number> = {
  HOME: 0,
  FIRST_COLLAPSE: 1,
  CRYSTAL_PASSAGES: 2,
  DREAM_CAVE: 3,
  BURNING_ROOTS: 4,
  COLLAPSING_TUNNEL: 5,
  FINAL_ESCAPE: 6,
};

function hash1D(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  return [c, ctx];
}

export function getSectionIndex(sectionId: WorldSectionId): number {
  return SECTION_INDEX_MAP[sectionId] ?? 0;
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
  const blendZone = 1600;
  const distToNext = next.startX - worldX;
  const blendT =
    distToNext < blendZone ? Math.max(0, Math.min(1, 1 - distToNext / blendZone)) : 0;
  return { currentIndex: idx, nextIndex: idx + 1, blendT };
}

interface RegionThemeSpec {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  farMountain: string;
  farHighlight: string;
  midArch: string;
  midRim: string;
  accent: string;
  glowRgba: string;
  floorTop: string;
  floorBody: string;
  floorDeep: string;
  floorRim: string;
  ceilBody: string;
  ceilRim: string;
  ink: string;
}

const REGION_THEMES: RegionThemeSpec[] = [
  // 0: HOME — warm sanctuary of golden moss, giant roots & amber crystals
  {
    skyTop: '#16100C',
    skyMid: '#2E2216',
    skyBottom: '#1B140E',
    farMountain: '#221811',
    farHighlight: 'rgba(245, 194, 92, 0.16)',
    midArch: '#2F2016',
    midRim: '#6B4A2D',
    accent: '#F59E0B',
    glowRgba: 'rgba(251, 191, 36, 0.22)',
    floorTop: '#4A6732',
    floorBody: '#3A281C',
    floorDeep: '#1E140E',
    floorRim: '#78964B',
    ceilBody: '#2B1D14',
    ceilRim: '#6E5038',
    ink: '#120C09',
  },
  // 1: FIRST_COLLAPSE — cracked sanctuary choked with golden dust & fractured stone
  {
    skyTop: '#18120F',
    skyMid: '#33241B',
    skyBottom: '#1C1410',
    farMountain: '#241914',
    farHighlight: 'rgba(232, 140, 73, 0.16)',
    midArch: '#31231C',
    midRim: '#75533E',
    accent: '#E88B49',
    glowRgba: 'rgba(232, 140, 73, 0.20)',
    floorTop: '#5E4B3B',
    floorBody: '#392B22',
    floorDeep: '#1D1511',
    floorRim: '#8C7059',
    ceilBody: '#2D211B',
    ceilRim: '#725646',
    ink: '#120C0A',
  },
  // 2: CRYSTAL_PASSAGES — deep violet-slate grottoes glittering with teal & amethyst crystals
  {
    skyTop: '#101220',
    skyMid: '#1F2038',
    skyBottom: '#131322',
    farMountain: '#171729',
    farHighlight: 'rgba(94, 214, 224, 0.18)',
    midArch: '#23233A',
    midRim: '#555A82',
    accent: '#5ED6E0',
    glowRgba: 'rgba(94, 214, 224, 0.22)',
    floorTop: '#36445A',
    floorBody: '#27293D',
    floorDeep: '#151624',
    floorRim: '#68B4C4',
    ceilBody: '#202236',
    ceilRim: '#5A6288',
    ink: '#0B0B14',
  },
  // 3: DREAM_CAVE — bioluminescent indigo chambers, giant mushrooms & luminous pools
  {
    skyTop: '#0C1422',
    skyMid: '#15253B',
    skyBottom: '#0E1726',
    farMountain: '#121D2E',
    farHighlight: 'rgba(125, 211, 252, 0.22)',
    midArch: '#1B2940',
    midRim: '#4A6C8F',
    accent: '#7DD3FC',
    glowRgba: 'rgba(56, 189, 248, 0.25)',
    floorTop: '#2E4A60',
    floorBody: '#212D3F',
    floorDeep: '#111824',
    floorRim: '#60A5CA',
    ceilBody: '#192436',
    ceilRim: '#4D7092',
    ink: '#090F18',
  },
  // 4: BURNING_ROOTS — charred subterranean forest lit by fierce amber fire & magma
  {
    skyTop: '#1A0D0A',
    skyMid: '#3C180E',
    skyBottom: '#1E0E0A',
    farMountain: '#24100C',
    farHighlight: 'rgba(249, 115, 22, 0.28)',
    midArch: '#2B130F',
    midRim: '#9A4322',
    accent: '#FB923C',
    glowRgba: 'rgba(249, 115, 22, 0.28)',
    floorTop: '#4A261B',
    floorBody: '#2C1814',
    floorDeep: '#150B09',
    floorRim: '#C2592B',
    ceilBody: '#24130F',
    ceilRim: '#7C3820',
    ink: '#0E0605',
  },
  // 5: COLLAPSING_TUNNEL — claustrophobic soot-dark stone passages & glowing cracks
  {
    skyTop: '#140E0E',
    skyMid: '#261817',
    skyBottom: '#140E0E',
    farMountain: '#1B1212',
    farHighlight: 'rgba(248, 113, 113, 0.16)',
    midArch: '#251B1A',
    midRim: '#6B4842',
    accent: '#F87171',
    glowRgba: 'rgba(239, 68, 68, 0.20)',
    floorTop: '#473633',
    floorBody: '#2D2120',
    floorDeep: '#161010',
    floorRim: '#7C5A52',
    ceilBody: '#231A19',
    ceilRim: '#664843',
    ink: '#0C0808',
  },
  // 6: FINAL_ESCAPE — stone tunnel breaching outward into warm golden sunlight
  {
    skyTop: '#241A12',
    skyMid: '#4C331D',
    skyBottom: '#2B1E14',
    farMountain: '#342316',
    farHighlight: 'rgba(251, 191, 36, 0.30)',
    midArch: '#3D2A1B',
    midRim: '#B07D48',
    accent: '#FBBF24',
    glowRgba: 'rgba(253, 224, 71, 0.28)',
    floorTop: '#6A533B',
    floorBody: '#3E2E21',
    floorDeep: '#1F1610',
    floorRim: '#C29157',
    ceilBody: '#302218',
    ceilRim: '#8B653E',
    ink: '#140D08',
  },
];

function drawPainterlyCrystalCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  mainCol: string,
  highlightCol: string,
  inkCol: string,
  glowCol: string
): void {
  // Soft atmospheric crystal bloom
  const glow = ctx.createRadialGradient(cx, baseY - h * 0.45, 4, cx, baseY - h * 0.45, w * 0.95);
  glow.addColorStop(0, glowCol);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, baseY - h * 0.45, w * 0.95, 0, Math.PI * 2);
  ctx.fill();

  const shards = [
    { ox: -0.26, w: 0.22, h: 0.54, tilt: -0.32 },
    { ox: -0.09, w: 0.26, h: 0.78, tilt: -0.11 },
    { ox: 0.08, w: 0.3, h: 0.98, tilt: 0.08 },
    { ox: 0.26, w: 0.22, h: 0.62, tilt: 0.3 },
  ];

  // Rock socket bed
  ctx.fillStyle = '#1E191E';
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 3, w * 0.42, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (const s of shards) {
    const sx = cx + w * s.ox;
    const sw = w * s.w;
    const sh = h * s.h;
    ctx.save();
    ctx.translate(sx, baseY - 2);
    ctx.rotate(s.tilt);

    // Main crystal facet
    const bodyGrad = ctx.createLinearGradient(0, -sh, 0, 0);
    bodyGrad.addColorStop(0, highlightCol);
    bodyGrad.addColorStop(0.45, mainCol);
    bodyGrad.addColorStop(1, '#1A1C2C');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.48, 0);
    ctx.lineTo(-sw * 0.38, -sh * 0.72);
    ctx.lineTo(0, -sh);
    ctx.lineTo(sw * 0.4, -sh * 0.68);
    ctx.lineTo(sw * 0.48, 0);
    ctx.closePath();
    ctx.fill();

    // Inner bright facet ridge
    ctx.fillStyle = highlightCol;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.36, -sh * 0.72);
    ctx.lineTo(0, -sh);
    ctx.lineTo(sw * 0.04, 0);
    ctx.lineTo(-sw * 0.22, 0);
    ctx.closePath();
    ctx.fill();

    // Hand-inked crisp outline
    ctx.globalAlpha = 1;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-sw * 0.48, 0);
    ctx.lineTo(-sw * 0.38, -sh * 0.72);
    ctx.lineTo(0, -sh);
    ctx.lineTo(sw * 0.4, -sh * 0.68);
    ctx.lineTo(sw * 0.48, 0);
    ctx.stroke();

    // Facet spine line
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -sh + 2);
    ctx.lineTo(sw * 0.04, -4);
    ctx.stroke();

    ctx.restore();
  }
}

function drawPainterlyMushroom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  capTop: string,
  capDark: string,
  gillCol: string,
  spotCol: string,
  inkCol: string
): void {
  const capY = baseY - h * 0.66;
  const stemTopW = w * 0.12;
  const stemBotW = w * 0.18;

  // Soft bioluminescent aura
  const aura = ctx.createRadialGradient(cx, capY + 6, 4, cx, capY + 6, w * 0.72);
  aura.addColorStop(0, gillCol + '55');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, capY + 6, w * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Curved organic stem
  const stemGrad = ctx.createLinearGradient(cx - stemBotW, 0, cx + stemBotW, 0);
  stemGrad.addColorStop(0, '#E2D9C8');
  stemGrad.addColorStop(0.55, '#B7B8C8');
  stemGrad.addColorStop(1, '#646A7D');
  ctx.fillStyle = stemGrad;
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - stemBotW, baseY);
  ctx.quadraticCurveTo(cx - stemTopW * 1.2, baseY - h * 0.35, cx - stemTopW, capY + 4);
  ctx.lineTo(cx + stemTopW, capY + 4);
  ctx.quadraticCurveTo(cx + stemTopW * 0.8, baseY - h * 0.35, cx + stemBotW, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing underside gills
  const gillGrad = ctx.createRadialGradient(cx, capY + 4, 2, cx, capY + 4, w * 0.46);
  gillGrad.addColorStop(0, '#FFFFFF');
  gillGrad.addColorStop(0.45, gillCol);
  gillGrad.addColorStop(1, capDark);
  ctx.fillStyle = gillGrad;
  ctx.beginPath();
  ctx.ellipse(cx, capY + 6, w * 0.45, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gill lines
  ctx.strokeStyle = 'rgba(20, 14, 18, 0.28)';
  ctx.lineWidth = 1;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * (w * 0.03), capY + 4);
    ctx.lineTo(cx + i * (w * 0.095), capY + 6 + h * 0.08);
    ctx.stroke();
  }

  // Painted dome cap
  const capGrad = ctx.createLinearGradient(cx - w * 0.3, capY - h * 0.34, cx + w * 0.3, capY + 8);
  capGrad.addColorStop(0, capTop);
  capGrad.addColorStop(0.65, capDark);
  capGrad.addColorStop(1, '#1B1420');
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.47, capY + 6);
  ctx.bezierCurveTo(
    cx - w * 0.46,
    capY - h * 0.34,
    cx + w * 0.46,
    capY - h * 0.34,
    cx + w * 0.47,
    capY + 6
  );
  ctx.quadraticCurveTo(cx, capY - 2, cx - w * 0.47, capY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft glowing spots on cap
  const spots = [
    { ox: -0.22, oy: -0.1, rx: 0.06, ry: 0.04 },
    { ox: -0.05, oy: -0.18, rx: 0.075, ry: 0.045 },
    { ox: 0.16, oy: -0.13, rx: 0.055, ry: 0.035 },
    { ox: 0.27, oy: -0.05, rx: 0.04, ry: 0.025 },
  ];
  ctx.fillStyle = spotCol;
  for (const sp of spots) {
    ctx.beginPath();
    ctx.ellipse(cx + w * sp.ox, capY + h * sp.oy, w * sp.rx, h * sp.ry, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
}

class HandDrawnWorldAssets {
  private initialized = false;

  public farStrips: LayerSurface[] = [];
  public midStrips: LayerSurface[] = [];
  public fgStrips: Map<'roots' | 'crystals' | 'tunnel' | 'fire', LayerSurface> = new Map();

  public floorStrips: LayerSurface[] = [];
  public ceilStrips: LayerSurface[] = [];
  public bridgeStrips: Map<BridgeStyleKey, LayerSurface> = new Map();
  public stoneBlockTile: LayerSurface | null = null;

  public homeHollow: LayerSurface | null = null;
  public ruinPillars: LayerSurface[] = [];
  public giantRoots: LayerSurface[] = [];
  public crystals: LayerSurface[] = [];
  public mushrooms: LayerSurface[] = [];
  public boulders: LayerSurface[] = [];
  public rubble: LayerSurface[] = [];
  public luminousPool: LayerSurface | null = null;

  public preload(): void {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;

    for (let i = 0; i < REGION_THEMES.length; i++) {
      const far = this.bakeFarStrip(i, REGION_THEMES[i]);
      if (far) this.farStrips.push(far);
      const mid = this.bakeMidStrip(i, REGION_THEMES[i]);
      if (mid) this.midStrips.push(mid);
      const fl = this.bakeFloorStrip(i, REGION_THEMES[i]);
      if (fl) this.floorStrips.push(fl);
      const ce = this.bakeCeilingStrip(i, REGION_THEMES[i]);
      if (ce) this.ceilStrips.push(ce);
    }

    const fgKinds: Array<'roots' | 'crystals' | 'tunnel' | 'fire'> = [
      'roots',
      'crystals',
      'tunnel',
      'fire',
    ];
    for (const k of fgKinds) {
      const fg = this.bakeForegroundStrip(k);
      if (fg) this.fgStrips.set(k, fg);
    }

    const bridgeKinds: BridgeStyleKey[] = [
      'root_bridge',
      'crystal_ledge',
      'mushroom_cap',
      'permeable',
    ];
    for (const bk of bridgeKinds) {
      const b = this.bakeBridgeStrip(bk);
      if (b) this.bridgeStrips.set(bk, b);
    }

    this.stoneBlockTile = this.bakeStoneBlockTile();
    this.homeHollow = this.bakeHomeHollow();
    this.ruinPillars = [this.bakeRuinPillar(false), this.bakeRuinPillar(true)].filter(
      (x): x is LayerSurface => x !== null
    );
    this.giantRoots = [
      this.bakeGiantRoot('living'),
      this.bakeGiantRoot('fractured'),
      this.bakeGiantRoot('burning'),
    ].filter((x): x is LayerSurface => x !== null);
    this.crystals = [0, 1, 2, 3]
      .map((v) => this.bakeCrystalStamp(v))
      .filter((x): x is LayerSurface => x !== null);
    this.mushrooms = [0, 1, 2]
      .map((v) => this.bakeMushroomStamp(v))
      .filter((x): x is LayerSurface => x !== null);
    this.boulders = [0, 1]
      .map((v) => this.bakeBoulderStamp(v))
      .filter((x): x is LayerSurface => x !== null);
    this.rubble = [0, 1]
      .map((v) => this.bakeRubbleStamp(v))
      .filter((x): x is LayerSurface => x !== null);
    this.luminousPool = this.bakeLuminousPool();
  }

  private bakeFarStrip(regionIdx: number, theme: RegionThemeSpec): LayerSurface | null {
    const W = 1440;
    const H = 720;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    // Atmospheric backdrop gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.45, theme.skyMid);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Distant recessed tunnel light halo (2 seamless cycles across 1440px)
    for (const cx of [360, 1080]) {
      const rad = ctx.createRadialGradient(cx, 320, 24, cx, 320, 340);
      rad.addColorStop(0, theme.glowRgba);
      rad.addColorStop(0.6, theme.farHighlight);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(cx - 340, 0, 680, H);
    }

    // Distant towering stalactite ceiling silhouettes (seamless wrap)
    ctx.fillStyle = theme.farMountain;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * W;
      const idx = i % steps;
      const wave =
        Math.sin((idx / steps) * Math.PI * 4) * 32 +
        Math.cos((idx / steps) * Math.PI * 8 + regionIdx) * 18 +
        hash1D(idx + regionIdx * 13) * 24;
      ctx.lineTo(x, 125 + wave);
    }
    ctx.lineTo(W, 0);
    ctx.closePath();
    ctx.fill();

    // Distant subterranean mountain ridge & cavernous horizon
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * W;
      const idx = i % steps;
      const ridge =
        Math.sin((idx / steps) * Math.PI * 4 + 1.1) * 44 +
        Math.cos((idx / steps) * Math.PI * 6 + regionIdx) * 24;
      ctx.lineTo(x, 420 + ridge);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Giant far cavern columns connecting floor & ceiling
    for (const colX of [190, 680, 1180]) {
      const cw = 48 + (regionIdx % 2) * 16;
      ctx.fillStyle = theme.farMountain;
      ctx.beginPath();
      ctx.moveTo(colX - cw * 0.9, 0);
      ctx.quadraticCurveTo(colX - cw * 0.4, 340, colX - cw, H);
      ctx.lineTo(colX + cw, H);
      ctx.quadraticCurveTo(colX + cw * 0.45, 340, colX + cw * 0.9, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Recessed deep dark archway tunnels
    for (const tx of [430, 960]) {
      const tGrad = ctx.createRadialGradient(tx, 360, 18, tx, 360, 165);
      tGrad.addColorStop(0, 'rgba(6, 5, 8, 0.85)');
      tGrad.addColorStop(0.65, 'rgba(8, 7, 12, 0.42)');
      tGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.ellipse(tx, 370, 130, 165, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  private bakeMidStrip(regionIdx: number, theme: RegionThemeSpec): LayerSurface | null {
    const W = 1440;
    const H = 720;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const drawWrappedArch = (cx: number, span: number, archTopY: number) => {
      for (const ox of [cx - W, cx, cx + W]) {
        ctx.save();
        ctx.fillStyle = theme.midArch;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ox - span * 0.56, 0);
        ctx.lineTo(ox + span * 0.56, 0);
        ctx.lineTo(ox + span * 0.5, H);
        ctx.lineTo(ox + span * 0.34, H);
        ctx.bezierCurveTo(
          ox + span * 0.32,
          archTopY + 80,
          ox + span * 0.16,
          archTopY,
          ox,
          archTopY
        );
        ctx.bezierCurveTo(
          ox - span * 0.16,
          archTopY,
          ox - span * 0.32,
          archTopY + 80,
          ox - span * 0.34,
          H
        );
        ctx.lineTo(ox - span * 0.5, H);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Warm rim light on inner arch curve
        ctx.strokeStyle = theme.midRim;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(ox - span * 0.33, H - 10);
        ctx.bezierCurveTo(
          ox - span * 0.31,
          archTopY + 80,
          ox - span * 0.15,
          archTopY + 2,
          ox,
          archTopY + 2
        );
        ctx.bezierCurveTo(
          ox + span * 0.15,
          archTopY + 2,
          ox + span * 0.31,
          archTopY + 80,
          ox + span * 0.33,
          H - 10
        );
        ctx.stroke();
        ctx.restore();
      }
    };

    // Massive cavern arches
    drawWrappedArch(280, 420, 145 + (regionIdx % 2) * 28);
    drawWrappedArch(980, 460, 125 + ((regionIdx + 1) % 2) * 32);

    // Region-specific midground details
    if (regionIdx === 0 || regionIdx === 1) {
      // Gnarled background tree-root silhouettes + ruined columns + moss
      for (const rx of [120, 560, 840, 1280]) {
        ctx.fillStyle = regionIdx === 0 ? '#3A2517' : '#2E1E17';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rx - 28, 0);
        ctx.quadraticCurveTo(rx + 26, 260, rx - 14, H);
        ctx.lineTo(rx + 28, H);
        ctx.quadraticCurveTo(rx + 62, 260, rx + 24, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (regionIdx === 1) {
          // Cracks on pillars/arches
          ctx.strokeStyle = '#120A08';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rx - 6, 180);
          ctx.lineTo(rx + 12, 240);
          ctx.lineTo(rx - 4, 300);
          ctx.stroke();
        }
      }
    } else if (regionIdx === 2) {
      // Crystal formations embedded in mid-background ledges
      for (const [cx, cy, w, h, col, hi] of [
        [150, 595, 110, 150, '#2DD4BF', '#A7F3D0'],
        [520, 610, 95, 130, '#8B5CF6', '#DDD6FE'],
        [810, 590, 120, 165, '#38BDF8', '#BAE6FD'],
        [1230, 605, 105, 140, '#2DD4BF', '#99F6E4'],
      ] as const) {
        drawPainterlyCrystalCluster(ctx, cx, cy, w, h, col, hi, theme.ink, 'rgba(94, 214, 224, 0.25)');
      }
    } else if (regionIdx === 3) {
      // Giant silhouettes of glowing mushrooms in midground
      for (const [mx, w, h, top, dark, gill] of [
        [165, 165, 220, '#6366F1', '#312E81', '#67E8F9'],
        [560, 135, 175, '#0EA5E9', '#1E3A8A', '#A5F3FC'],
        [880, 180, 245, '#8B5CF6', '#3B0764', '#67E8F9'],
        [1250, 140, 185, '#0284C7', '#1E293B', '#7DD3FC'],
      ] as const) {
        drawPainterlyMushroom(ctx, mx, 625, w, h, top, dark, gill, '#E0F2FE', theme.ink);
      }
    } else if (regionIdx === 4) {
      // Charred roots with glowing magma veins
      for (const rx of [160, 520, 890, 1240]) {
        ctx.fillStyle = '#1D0F0C';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(rx - 22, 0);
        ctx.quadraticCurveTo(rx + 36, 300, rx - 10, H);
        ctx.lineTo(rx + 32, H);
        ctx.quadraticCurveTo(rx + 72, 300, rx + 26, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rx + 4, 70);
        ctx.quadraticCurveTo(rx + 42, 300, rx + 10, 590);
        ctx.stroke();
      }
    } else if (regionIdx === 5) {
      // Cracked tunnel masonry ribs
      for (const px of [140, 500, 840, 1200]) {
        ctx.fillStyle = '#241B1A';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2.4;
        for (let by = 40; by < 620; by += 64) {
          ctx.beginPath();
          ctx.roundRect(px - 28, by, 56, 58, 6);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      // Final escape: stone masonry archway ribs bathed in warm gold rim light
      for (const px of [180, 620, 1080]) {
        ctx.fillStyle = '#38271B';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2.4;
        for (let by = 50; by < 620; by += 68) {
          ctx.beginPath();
          ctx.roundRect(px - 26, by, 52, 62, 6);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    return canvas;
  }

  private bakeForegroundStrip(kind: 'roots' | 'crystals' | 'tunnel' | 'fire'): LayerSurface | null {
    const W = 1440;
    const H = 720;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const topCol = kind === 'fire' ? '#160907' : '#09070A';
    ctx.fillStyle = topCol;

    // Top edge organic canopy / stalactites (strictly y <= 54 so ceiling/gameplay stays crystal clear)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= W; x += 60) {
      const idx = (x / 60) % 24;
      const depth =
        kind === 'crystals'
          ? 24 + (idx % 3) * 12
          : 22 + Math.sin(idx * 0.9) * 14 + hash1D(idx * 3.1) * 16;
      ctx.lineTo(x, depth);
    }
    ctx.lineTo(W, 0);
    ctx.closePath();
    ctx.fill();

    // Sweeping foreground root/tendril silhouettes at top corners
    if (kind === 'roots' || kind === 'fire') {
      ctx.strokeStyle = kind === 'fire' ? '#1B0B08' : '#0D0908';
      ctx.lineCap = 'round';
      for (const sx of [160, 640, 1120]) {
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(sx, -8);
        ctx.quadraticCurveTo(sx + 55, 28, sx + 125, 48);
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sx + 65, 24);
        ctx.quadraticCurveTo(sx + 100, 44, sx + 140, 52);
        ctx.stroke();
      }
    }

    // Bottom edge dark framing silhouettes (strictly y >= 662, safely below floor at y=620)
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 60) {
      const idx = (x / 60) % 24;
      const top = H - (26 + Math.cos(idx * 0.8) * 13 + hash1D(idx * 5.7) * 16);
      ctx.lineTo(x, top);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Rim accent along foreground rock edge
    ctx.strokeStyle =
      kind === 'crystals'
        ? 'rgba(94, 214, 224, 0.28)'
        : kind === 'fire'
          ? 'rgba(249, 115, 22, 0.28)'
          : 'rgba(232, 168, 73, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 60) {
      const idx = (x / 60) % 24;
      const top = H - (26 + Math.cos(idx * 0.8) * 13 + hash1D(idx * 5.7) * 16);
      if (x === 0) ctx.moveTo(x, top);
      else ctx.lineTo(x, top);
    }
    ctx.stroke();

    return canvas;
  }

  private bakeFloorStrip(regionIdx: number, theme: RegionThemeSpec): LayerSurface | null {
    const W = 512;
    const H = 120;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    // Deep bedrock body
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, H);
    bodyGrad.addColorStop(0, theme.floorBody);
    bodyGrad.addColorStop(0.55, theme.floorDeep);
    bodyGrad.addColorStop(1, '#090708');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(0, 0, W, H);

    // Sculpted layered stones & roots inside bedrock (seamless horizontal wrap)
    for (let i = 0; i < 8; i++) {
      const bx = i * 64 + 8;
      const by = 24 + (i % 3) * 16;
      const bw = 48 + (i % 2) * 14;
      const bh = 28 + (i % 3) * 8;
      for (const ox of [bx - W, bx, bx + W]) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox, by, bw, bh, 9);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ox + 6, by + 3);
        ctx.lineTo(ox + bw - 8, by + 3);
        ctx.stroke();
      }
    }

    // Glowing magma fissures in Burning Roots / Tunnel
    if (regionIdx === 4 || regionIdx === 5) {
      ctx.strokeStyle = regionIdx === 4 ? '#FB923C' : '#EF4444';
      ctx.lineWidth = 2.6;
      for (let x = 40; x < W; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x + 22, 56);
        ctx.lineTo(x + 8, 88);
        ctx.stroke();
      }
    }

    // Top organic walkable crust aligned strictly along y = 0..14 (exact AABB match)
    const crustGrad = ctx.createLinearGradient(0, 0, 0, 16);
    crustGrad.addColorStop(0, theme.floorRim);
    crustGrad.addColorStop(0.45, theme.floorTop);
    crustGrad.addColorStop(1, theme.floorBody);
    ctx.fillStyle = crustGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    for (let x = W; x >= 0; x -= 32) {
      const idx = (x / 32) % 16;
      const droop = 10 + Math.sin((idx / 16) * Math.PI * 4) * 4 + (idx % 2) * 3;
      ctx.lineTo(x, droop);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp inked underside of crust + bright top bevel
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const idx = (x / 32) % 16;
      const droop = 10 + Math.sin((idx / 16) * Math.PI * 4) * 4 + (idx % 2) * 3;
      if (x === 0) ctx.moveTo(x, droop);
      else ctx.lineTo(x, droop);
    }
    ctx.stroke();

    ctx.fillStyle = theme.floorRim;
    ctx.fillRect(0, 0, W, 3);

    // Moss / crystal tufts in Home & Crystal Passages
    if (regionIdx === 0) {
      ctx.fillStyle = '#6B8E3D';
      for (let x = 14; x < W; x += 48) {
        ctx.beginPath();
        ctx.ellipse(x, 4, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return canvas;
  }

  private bakeCeilingStrip(regionIdx: number, theme: RegionThemeSpec): LayerSurface | null {
    const W = 512;
    const H = 88;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#090708');
    grad.addColorStop(0.75, theme.ceilBody);
    grad.addColorStop(1, theme.ceilRim);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Embedded ceiling strata blocks
    for (let i = 0; i < 8; i++) {
      const bx = i * 64 + 6;
      const by = 14 + (i % 2) * 14;
      for (const ox of [bx - W, bx, bx + W]) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox, by, 50, 26, 7);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Bottom clingable rock crust (aligned strictly at y = H)
    ctx.fillStyle = theme.ceilRim;
    ctx.fillRect(0, H - 5, W, 5);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, H - 14);
    for (let x = 0; x <= W; x += 32) {
      const idx = (x / 32) % 16;
      const y = H - 14 - Math.sin((idx / 16) * Math.PI * 4) * 4;
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (regionIdx === 4 || regionIdx === 5) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
      ctx.lineWidth = 2;
      for (let x = 48; x < W; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x + 14, 48);
        ctx.stroke();
      }
    }

    return canvas;
  }

  private bakeBridgeStrip(kind: BridgeStyleKey): LayerSurface | null {
    const W = 256;
    const H = 34;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    if (kind === 'root_bridge') {
      // Intertwined gnarled dark wood bridge with moss & amber rim
      ctx.fillStyle = '#4A2D1B';
      ctx.strokeStyle = '#120A07';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(W, 2);
      for (let x = W; x >= 0; x -= 32) {
        ctx.lineTo(x, 22 + Math.sin((x / W) * Math.PI * 4) * 5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top walkable highlight bark & moss
      ctx.fillStyle = '#855836';
      ctx.fillRect(0, 1, W, 5);
      ctx.fillStyle = '#5D7E3A';
      for (let x = 12; x < W; x += 56) {
        ctx.beginPath();
        ctx.ellipse(x, 4, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Twisted vine lines
      ctx.strokeStyle = '#2B180E';
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 6);
        ctx.bezierCurveTo(x + 16, 16, x + 32, 6, x + 48, 18);
        ctx.stroke();
      }
    } else if (kind === 'crystal_ledge') {
      // Faceted glowing mineral bridge
      const grad = ctx.createLinearGradient(0, 0, 0, 24);
      grad.addColorStop(0, '#99F6E4');
      grad.addColorStop(0.28, '#2DD4BF');
      grad.addColorStop(1, '#115E59');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#0A191E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(W, 1);
      for (let x = W; x >= 0; x -= 32) {
        ctx.lineTo(x, x % 64 === 0 ? 22 : 16);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#CCFBF1';
      ctx.fillRect(0, 1, W, 3.5);
    } else if (kind === 'mushroom_cap') {
      // Bioluminescent spongy mushroom shelf
      const grad = ctx.createLinearGradient(0, 0, 0, 26);
      grad.addColorStop(0, '#7DD3FC');
      grad.addColorStop(0.35, '#4F46E5');
      grad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#0B0B1E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(1, 1, W - 2, 22, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(4, 1, W - 8, 4);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.6)';
      for (let x = 22; x < W - 16; x += 42) {
        ctx.beginPath();
        ctx.ellipse(x, 10, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Carved ancient subterranean bridge lintel
      ctx.fillStyle = '#573B28';
      ctx.strokeStyle = '#120A07';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(1, 1, W - 2, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E8A849';
      ctx.fillRect(2, 1, W - 4, 4);
      ctx.strokeStyle = '#1D110A';
      for (let x = 32; x < W; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 5);
        ctx.lineTo(x, 20);
        ctx.stroke();
      }
    }

    return canvas;
  }

  private bakeStoneBlockTile(): LayerSurface | null {
    const W = 128;
    const H = 64;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    ctx.fillStyle = '#2B2321';
    ctx.fillRect(0, 0, W, H);

    const blocks = [
      [2, 2, 60, 28],
      [66, 2, 60, 28],
      [2, 34, 38, 28],
      [44, 34, 48, 28],
      [96, 34, 30, 28],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      const g = ctx.createLinearGradient(bx, by, bx, by + bh);
      g.addColorStop(0, '#4E413C');
      g.addColorStop(1, '#261E1C');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#120D0B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 240, 215, 0.14)';
      ctx.fillRect(bx + 4, by + 2, bw - 8, 3);
    }

    return canvas;
  }

  private bakeHomeHollow(): LayerSurface | null {
    const W = 320;
    const H = 290;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const cx = W * 0.5;
    const baseY = H - 8;

    // Warm golden ambient glow emanating from den
    const aura = ctx.createRadialGradient(cx, baseY - 68, 12, cx, baseY - 68, 130);
    aura.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // Massive twisted tree-root arch mound matching MP4 frame 00:00
    const barkGrad = ctx.createLinearGradient(cx, 18, cx, baseY);
    barkGrad.addColorStop(0, '#5E3C24');
    barkGrad.addColorStop(0.6, '#3D2617');
    barkGrad.addColorStop(1, '#22140C');
    ctx.fillStyle = barkGrad;
    ctx.strokeStyle = '#120A07';
    ctx.lineWidth = 3.2;

    ctx.beginPath();
    ctx.moveTo(14, baseY);
    ctx.bezierCurveTo(22, 175, 58, 72, cx, 32);
    ctx.bezierCurveTo(W - 58, 72, W - 22, 175, W - 14, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sweeping gnarled branches at crown
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3D2617';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 42);
    ctx.quadraticCurveTo(cx - 58, 22, cx - 98, 12);
    ctx.moveTo(cx + 12, 42);
    ctx.quadraticCurveTo(cx + 58, 20, cx + 96, 10);
    ctx.stroke();

    // Bark grain lines following arch curvature
    ctx.strokeStyle = '#1E120B';
    ctx.lineWidth = 2.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 16, 48 + Math.abs(i) * 8);
      ctx.quadraticCurveTo(cx + i * 38, 145, cx + i * 42, baseY - 14);
      ctx.stroke();
    }

    // Cozy inner arched den cavity
    const denGrad = ctx.createRadialGradient(cx, baseY - 40, 10, cx, baseY - 40, 88);
    denGrad.addColorStop(0, '#2A190E');
    denGrad.addColorStop(0.7, '#160D08');
    denGrad.addColorStop(1, '#0C0705');
    ctx.fillStyle = denGrad;
    ctx.strokeStyle = '#120A07';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 72, baseY);
    ctx.bezierCurveTo(cx - 72, baseY - 102, cx + 72, baseY - 102, cx + 72, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim highlight inside root doorway
    ctx.strokeStyle = 'rgba(245, 194, 92, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 67, baseY - 8);
    ctx.bezierCurveTo(cx - 66, baseY - 96, cx + 66, baseY - 96, cx + 67, baseY - 8);
    ctx.stroke();

    // Plush moss beds flanking doorway
    ctx.fillStyle = '#4C6B32';
    ctx.strokeStyle = '#120A07';
    ctx.lineWidth = 2.2;
    for (const [mx, rot] of [
      [56, -0.15],
      [W - 56, 0.15],
    ] as const) {
      ctx.save();
      ctx.translate(mx, baseY - 10);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    return canvas;
  }

  private bakeRuinPillar(broken: boolean): LayerSurface | null {
    const W = 80;
    const H = 260;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const topY = broken ? 76 : 14;
    const grad = ctx.createLinearGradient(16, 0, W - 16, 0);
    grad.addColorStop(0, '#5E5955');
    grad.addColorStop(0.5, '#3E3936');
    grad.addColorStop(1, '#221E1C');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#110D0C';
    ctx.lineWidth = 2.6;

    // Column shaft
    ctx.beginPath();
    if (broken) {
      ctx.moveTo(18, topY + 14);
      ctx.lineTo(34, topY);
      ctx.lineTo(52, topY + 18);
      ctx.lineTo(62, topY + 10);
    } else {
      ctx.moveTo(18, topY);
      ctx.lineTo(62, topY);
    }
    ctx.lineTo(62, H - 16);
    ctx.lineTo(18, H - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fluting vertical lines & cracks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.lineWidth = 1.6;
    for (const fx of [28, 40, 52]) {
      ctx.beginPath();
      ctx.moveTo(fx, topY + 18);
      ctx.lineTo(fx, H - 20);
      ctx.stroke();
    }

    // Capital & base plinth
    if (!broken) {
      ctx.fillStyle = '#4E4944';
      ctx.strokeStyle = '#110D0C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(10, 6, 60, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#4A443F';
    ctx.strokeStyle = '#110D0C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(10, H - 20, 60, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Moss cap
    ctx.fillStyle = '#4C6B32';
    ctx.beginPath();
    ctx.ellipse(32, topY + 10, 16, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();

    return canvas;
  }

  private bakeGiantRoot(mode: 'living' | 'fractured' | 'burning'): LayerSurface | null {
    const W = 160;
    const H = 340;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const isBurn = mode === 'burning';
    const grad = ctx.createLinearGradient(20, 0, W - 20, H);
    grad.addColorStop(0, isBurn ? '#26120E' : '#5B3B24');
    grad.addColorStop(0.5, isBurn ? '#1B0C09' : '#3C2516');
    grad.addColorStop(1, isBurn ? '#120706' : '#24150C');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#100907';
    ctx.lineWidth = 3;

    const drawTrunk = (topY: number, botY: number) => {
      ctx.beginPath();
      ctx.moveTo(W * 0.3, topY);
      ctx.bezierCurveTo(W * 0.72, topY + (botY - topY) * 0.35, W * 0.18, topY + (botY - topY) * 0.7, W * 0.24, botY);
      ctx.lineTo(W * 0.52, botY);
      ctx.bezierCurveTo(W * 0.48, topY + (botY - topY) * 0.7, W * 0.96, topY + (botY - topY) * 0.35, W * 0.62, topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    if (mode === 'fractured') {
      drawTrunk(0, 148);
      drawTrunk(196, H);
    } else {
      drawTrunk(0, H);
      // Bark striations or glowing embers
      ctx.strokeStyle = isBurn ? '#F97316' : 'rgba(195, 140, 88, 0.38)';
      ctx.lineWidth = isBurn ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.42, 16);
      ctx.bezierCurveTo(W * 0.78, H * 0.35, W * 0.28, H * 0.7, W * 0.36, H - 16);
      ctx.stroke();
    }

    return canvas;
  }

  private bakeCrystalStamp(variant: number): LayerSurface | null {
    const W = 136;
    const H = 140;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const pals = [
      ['#2DD4BF', '#A7F3D0', 'rgba(45, 212, 191, 0.28)'],
      ['#9333EA', '#E9D5FF', 'rgba(168, 85, 247, 0.26)'],
      ['#38BDF8', '#BAE6FD', 'rgba(56, 189, 248, 0.28)'],
      ['#F59E0B', '#FEF08A', 'rgba(245, 158, 11, 0.26)'],
    ];
    const [mainCol, hiCol, glowCol] = pals[variant % pals.length];
    drawPainterlyCrystalCluster(ctx, W * 0.5, H - 8, 96, 112, mainCol, hiCol, '#100D14', glowCol);
    return canvas;
  }

  private bakeMushroomStamp(variant: number): LayerSurface | null {
    const W = 144;
    const H = 160;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const pals = [
      ['#F59E0B', '#92400E', '#FDE68A', '#FEF3C7'], // 0: Warm golden home mushroom
      ['#818CF8', '#312E81', '#67E8F9', '#E0F2FE'], // 1: Dream violet-cyan mushroom
      ['#38BDF8', '#0F4C5C', '#A5F3FC', '#ECFEFF'], // 2: Dream teal-cyan mushroom
    ];
    const [top, dark, gill, spot] = pals[variant % pals.length];
    drawPainterlyMushroom(ctx, W * 0.5, H - 6, 118, 128, top, dark, gill, spot, '#120D14');
    return canvas;
  }

  private bakeBoulderStamp(variant: number): LayerSurface | null {
    const W = 84;
    const H = 84;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const cx = W * 0.5;
    const cy = H * 0.5;
    const r = 34;

    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, variant === 0 ? '#786254' : '#64544C');
    grad.addColorStop(0.55, '#463730');
    grad.addColorStop(1, '#231A16');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#110B09';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.88, cy - r * 0.35);
    ctx.lineTo(cx - r * 0.3, cy - r * 0.92);
    ctx.lineTo(cx + r * 0.52, cy - r * 0.78);
    ctx.lineTo(cx + r * 0.92, cy - r * 0.08);
    ctx.lineTo(cx + r * 0.58, cy + r * 0.85);
    ctx.lineTo(cx - r * 0.45, cy + r * 0.88);
    ctx.lineTo(cx - r * 0.92, cy + r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner stone bevel & crack
    ctx.strokeStyle = 'rgba(255, 226, 195, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy - r * 0.3);
    ctx.lineTo(cx - r * 0.25, cy - r * 0.75);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.62);
    ctx.stroke();

    ctx.strokeStyle = '#18100D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 10);
    ctx.lineTo(cx + 6, cy + 4);
    ctx.lineTo(cx - 4, cy + 16);
    ctx.stroke();

    return canvas;
  }

  private bakeRubbleStamp(variant: number): LayerSurface | null {
    const W = 96;
    const H = 48;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const rocks =
      variant === 0
        ? [
            [24, 34, 18, 12],
            [52, 32, 22, 14],
            [74, 38, 12, 8],
          ]
        : [
            [20, 36, 14, 10],
            [44, 30, 20, 16],
            [70, 35, 16, 11],
          ];

    for (const [rx, ry, rw, rh] of rocks) {
      ctx.fillStyle = '#4A3B33';
      ctx.strokeStyle = '#120C0A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rx - rw, ry + rh * 0.6);
      ctx.lineTo(rx - rw * 0.6, ry - rh);
      ctx.lineTo(rx + rw * 0.4, ry - rh * 0.8);
      ctx.lineTo(rx + rw, ry + rh * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return canvas;
  }

  private bakeLuminousPool(): LayerSurface | null {
    const W = 220;
    const H = 44;
    const pair = makeCanvas(W, H);
    if (!pair) return null;
    const [canvas, ctx] = pair;

    const aura = ctx.createRadialGradient(W * 0.5, H * 0.5, 12, W * 0.5, H * 0.5, W * 0.5);
    aura.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
    aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.25)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.55, W * 0.42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.52, W * 0.22, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    return canvas;
  }
}

export const worldAssets = new HandDrawnWorldAssets();

export function drawTiledParallaxLayer(
  ctx: CanvasRenderingContext2D,
  surface: LayerSurface,
  scrollPx: number,
  viewWidth: number,
  viewHeight: number,
  alpha = 1
): void {
  if (alpha <= 0.005) return;
  const tileW = surface.width;
  const tileH = Math.max(viewHeight, surface.height);
  const offset = ((scrollPx % tileW) + tileW) % tileW;
  const startX = -offset;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (alpha < 0.999) ctx.globalAlpha *= alpha;
  for (let x = startX; x < viewWidth + tileW; x += tileW) {
    ctx.drawImage(surface, 0, 0, surface.width, surface.height, x, 0, tileW, tileH);
  }
  ctx.restore();
}

export function drawTiledWorldHorizontal(
  ctx: CanvasRenderingContext2D,
  surface: LayerSurface,
  destX: number,
  destY: number,
  destW: number,
  destH: number
): void {
  if (destW <= 0 || destH <= 0) return;
  const tileW = surface.width;
  const startX = Math.floor(destX);
  const endX = Math.ceil(destX + destW);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.beginPath();
  ctx.rect(startX, Math.floor(destY), endX - startX, Math.ceil(destH));
  ctx.clip();

  const firstTileX = Math.floor(startX / tileW) * tileW;
  for (let x = firstTileX; x < endX; x += tileW) {
    ctx.drawImage(surface, x, destY, tileW, destH);
  }
  ctx.restore();
}
