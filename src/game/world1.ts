import { WORLD1_BEATMAP } from './beatmap';
import {
  GAME_CONFIG,
  type AmbientProp,
  type BeatCueMarker,
  type BiomePalette,
  type FallingRock,
  type Hazard,
  type MusicTimelineEvent,
  type Platform,
  type WorldDefinition,
  type ZoneMarker,
} from './types';

export const WORLD1_MUSIC_URL = '/assets/aistudio/Cataclysm_Escape_6d77852c.mp3';

const SPEED = GAME_CONFIG.RUN_SPEED;
const START_X = 480;

function xAtTime(sec: number): number {
  return Math.round(START_X + sec * SPEED);
}

/**
 * Cohesive geological evolution across the same subterranean cavern system:
 * Warm earthen root sanctuary -> cracked ruins -> deeper crystal & water passages ->
 * root fires & glowing fissures -> collapsing stone tunnels -> sunlit exterior breach.
 */
const BIOMES: BiomePalette[] = [
  {
    sectionId: 'HOME',
    name: 'Escena · Estancia Inicial',
    startX: 0,
    bgTop: '#191410',
    bgBottom: '#292017',
    farSilhouette: '#211912',
    midRock: '#2C2219',
    stoneFill: '#362A20',
    stoneEdge: '#735B44',
    ambientGlow: 'rgba(245, 194, 92, 0.16)',
    accentColor: '#E8A849',
    darkness: 0.08,
  },
  {
    sectionId: 'FIRST_COLLAPSE',
    name: 'Sección 2 · El Primer Derrumbe',
    startX: xAtTime(0.0),
    bgTop: '#1A1412',
    bgBottom: '#2A1E19',
    farSilhouette: '#221814',
    midRock: '#2E221D',
    stoneFill: '#352822',
    stoneEdge: '#755748',
    ambientGlow: 'rgba(232, 140, 73, 0.14)',
    accentColor: '#E88B49',
    darkness: 0.12,
  },
  {
    sectionId: 'CRYSTAL_PASSAGES',
    name: 'Sección 3 · Pasajes Cristalinos',
    startX: xAtTime(15.45),
    bgTop: '#141522',
    bgBottom: '#222134',
    farSilhouette: '#1A1A29',
    midRock: '#262538',
    stoneFill: '#2F2C3D',
    stoneEdge: '#666B8A',
    ambientGlow: 'rgba(94, 214, 224, 0.16)',
    accentColor: '#5ED6E0',
    darkness: 0.16,
  },
  {
    sectionId: 'DREAM_CAVE',
    name: 'Sección 4 · La Cueva del Sueño',
    startX: xAtTime(38.0),
    bgTop: '#111824',
    bgBottom: '#1C2638',
    farSilhouette: '#161E2C',
    midRock: '#212B3D',
    stoneFill: '#2A3342',
    stoneEdge: '#5B758A',
    ambientGlow: 'rgba(56, 189, 248, 0.18)',
    accentColor: '#7DD3FC',
    darkness: 0.2,
  },
  {
    sectionId: 'BURNING_ROOTS',
    name: 'Sección 5 · Las Raíces Incendiadas',
    startX: xAtTime(59.75),
    bgTop: '#1C110E',
    bgBottom: '#301711',
    farSilhouette: '#24130F',
    midRock: '#2E1A15',
    stoneFill: '#33201B',
    stoneEdge: '#80452E',
    ambientGlow: 'rgba(249, 115, 22, 0.22)',
    accentColor: '#FB923C',
    darkness: 0.18,
  },
  {
    sectionId: 'COLLAPSING_TUNNEL',
    name: 'Sección 6 · El Túnel en Colapso',
    startX: xAtTime(102.5),
    bgTop: '#161010',
    bgBottom: '#261816',
    farSilhouette: '#1E1413',
    midRock: '#291C1B',
    stoneFill: '#2F2220',
    stoneEdge: '#724D45',
    ambientGlow: 'rgba(239, 68, 68, 0.18)',
    accentColor: '#F87171',
    darkness: 0.24,
  },
  {
    sectionId: 'FINAL_ESCAPE',
    name: 'Sección 7 · Escape al Exterior',
    startX: xAtTime(133.6),
    bgTop: '#211813',
    bgBottom: '#3E291A',
    farSilhouette: '#2E2017',
    midRock: '#38271C',
    stoneFill: '#3B2B20',
    stoneEdge: '#A67A4E',
    ambientGlow: 'rgba(251, 191, 36, 0.24)',
    accentColor: '#FBBF24',
    darkness: 0.08,
  },
];

function buildWorld1(): WorldDefinition {
  const platforms: Platform[] = [];
  const hazards: Hazard[] = [];
  const fallingRocks: FallingRock[] = [];
  const props: AmbientProp[] = [];
  const beatCues: BeatCueMarker[] = [];
  const musicTimeline: MusicTimelineEvent[] = [];
  const zones: ZoneMarker[] = [];

  let pId = 1;
  let hId = 1;
  let rId = 1;
  let propId = 1;
  let cueId = 1;
  let evId = 1;

  const addPlat = (
    x: number,
    y: number,
    width: number,
    height: number,
    surface: 'solid' | 'permeable',
    kind: Platform['kind']
  ) => {
    platforms.push({ id: `p-${pId++}`, x, y, width, height, surface, kind });
  };

  const addBeatCue = (timeSec: number, kind: BeatCueMarker['kind'], y = 620) => {
    beatCues.push({
      id: `cue-${cueId++}`,
      x: xAtTime(timeSec),
      y,
      time: timeSec,
      kind,
    });
  };

  const addSpikeUp = (x: number, baseY = 620, width = 44, height = 46) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - height, width, height, kind: 'spike_up' });
  };

  const addSpikeDown = (x: number, topY = 72, width = 46, height = 58) => {
    hazards.push({ id: `h-${hId++}`, x, y: topY, width, height, kind: 'spike_down' });
  };

  const addFireBed = (x: number, baseY = 620, width = 135, height = 44) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - height, width, height, kind: 'fire_bed', intensity: 1 });
  };

  const addMagmaCrack = (x: number, baseY = 620, width = 115) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - 12, width, height: 18, kind: 'magma_crack' });
  };

  // Multi-scale collapsing boulders: triggerLeadPx calibrated to 430 px/s (~0.62s telegraph = ~266px + flight)
  const addRock = (
    x: number,
    targetY: number,
    width: number,
    height: number,
    triggerLeadPx: number,
    lethal: boolean,
    scale = 1,
    telegraphDuration = 0.58
  ) => {
    fallingRocks.push({
      id: `r-${rId++}`,
      x,
      y: 68,
      startY: 68,
      targetY,
      width,
      height,
      vy: 0,
      rotation: 0,
      rotSpeed: lethal ? 2.1 : 2.8,
      triggerX: x - triggerLeadPx,
      telegraphDuration,
      telegraphTimer: 0,
      state: 'idle',
      lethal,
      settled: false,
      scale,
    });
  };

  const addProp = (
    kind: AmbientProp['kind'],
    x: number,
    y: number,
    width: number,
    height: number,
    layer: AmbientProp['layer'] = 'mid',
    opts: Partial<Pick<AmbientProp, 'colorVariant' | 'flipX' | 'inverted'>> = {}
  ) => {
    props.push({
      id: `prop-${propId++}`,
      kind,
      x,
      y,
      width,
      height,
      layer,
      seed: propId * 1.37,
      ...opts,
    });
  };

  const addMusicEv = (
    time: number,
    type: MusicTimelineEvent['type'],
    intensity: number,
    duration = 0.45,
    x?: number
  ) => {
    musicTimeline.push({
      id: `ev-${evId++}`,
      time,
      type,
      intensity,
      duration,
      x,
      triggered: false,
    });
  };

  const beatTime = (beatNum: number) =>
    WORLD1_BEATMAP.offsetSec + beatNum * (60 / WORLD1_BEATMAP.bpm);

  // =========================================================================
  // CONTINUOUS FLOOR & CEILING ARCHITECTURE (70,600 px at 430 px/s)
  // =========================================================================
  const floorGaps: Array<[number, number]> = [
    [9400, 9710],   // Crystal chasm 1 (bridge/ceiling)
    [14250, 14560], // Crystal chasm 2 (ceiling switch)
    [21100, 21440], // Dream Cave glowing pool chasm
    [31300, 31640], // Burning Roots magma chasm
    [38800, 39140], // Burning Roots twin chasm
    [48600, 48960], // Collapsing tunnel pit
    [54300, 54660], // Collapsing tunnel chasm
    [62500, 62840], // Final escape chasm
    [66600, 66940], // Final climb chasm
  ];

  let cursor = 0;
  for (const [gapStart, gapEnd] of floorGaps) {
    addPlat(cursor, 620, gapStart - cursor, 100, 'solid', 'floor');
    cursor = gapEnd;
  }
  addPlat(cursor, 620, 70600 - cursor, 100, 'solid', 'floor');

  const ceilingGaps: Array<[number, number]> = [
    [0, 520],       // Home sunbeam skylight
    [19100, 19750], // Dream Cave waterfall shaft
    [68900, 70600], // Final exterior sunlight opening!
  ];

  cursor = 0;
  for (const [gapStart, gapEnd] of ceilingGaps) {
    if (gapStart > cursor) {
      addPlat(cursor, 0, gapStart - cursor, 72, 'solid', 'ceiling');
    }
    cursor = gapEnd;
  }
  if (cursor < 70600) {
    addPlat(cursor, 0, 70600 - cursor, 72, 'solid', 'ceiling');
  }

  // =========================================================================
  // ESTANCIA INICIAL & PRIMER DERRUMBE (x: 0 .. 7,124 | 0s .. 15.45s)
  // =========================================================================
  zones.push({
    x: 520,
    title: 'EL HOGAR DERRUMBADO',
    subtitle: 'Escapa del colapso subterráneo',
  });

  // Rich sanctuary architecture for the 16.5s 5-scene intro
  addProp('sunbeam', 45, 0, 420, 620, 'far');
  addProp('cavern_arch', 360, 72, 260, 548, 'far');
  addProp('home_hollow', 155, 345, 290, 280, 'mid');
  addProp('ruin_pillar', 75, 190, 58, 430, 'far');
  addProp('ruin_pillar', 520, 150, 62, 470, 'far');
  addProp('giant_root', 10, 30, 260, 400, 'mid');
  addProp('giant_root', 395, 50, 230, 370, 'mid', { flipX: true });
  addProp('glow_mushroom', 125, 562, 42, 58, 'mid', { colorVariant: 0 });
  addProp('glow_mushroom', 450, 568, 38, 52, 'mid', { colorVariant: 0 });
  addProp('crystal_cluster', 610, 550, 74, 70, 'mid', { colorVariant: 3 }); // warm amber home crystal
  addProp('hanging_vine', 290, 35, 95, 180, 'near');
  addProp('hanging_vine', 515, 30, 80, 150, 'near');

  // Rhythm-aligned intro obstacles (132.4 BPM beats)
  // Beat 4 (2.46s -> x=1539): first single spike with beat jump cue 140px ahead
  addBeatCue(beatTime(4), 'jump');
  addSpikeUp(xAtTime(beatTime(4)) + 110);
  addProp('wall_crack', 1320, 140, 150, 260, 'far');
  addProp('stalactite_cluster', 1750, 72, 160, 95, 'mid');

  // Beat 10 (5.18s -> x=2707): permeable root bridge + lower spike
  addBeatCue(beatTime(10), 'jump');
  addPlat(xAtTime(beatTime(10)) + 90, 515, 520, 18, 'permeable', 'root_bridge');
  addSpikeUp(xAtTime(beatTime(11)) + 95);
  addProp('giant_root', 2740, 72, 180, 310, 'far');

  // Beat 17 (8.35s -> x=4070): solid low stone block + ceiling switch cue
  addBeatCue(beatTime(17), 'switch');
  addPlat(xAtTime(beatTime(17)) + 160, 545, 86, 75, 'solid', 'obstacle');
  addBeatCue(beatTime(20), 'switch', 72);
  addSpikeDown(xAtTime(beatTime(21)) + 90, 72, 48, 64);

  // Beat 25 (11.98s -> x=5630): elevated root bridge, ambient collapse pebble & first telegraphed falling rock
  addBeatCue(beatTime(25), 'jump');
  addPlat(xAtTime(beatTime(25)) + 95, 515, 440, 18, 'permeable', 'root_bridge');
  addRock(4850, 620, 44, 42, 320, false, 0.85, 0.45);
  addProp('cavern_arch', 5750, 72, 300, 548, 'far');
  addRock(xAtTime(beatTime(29)), 620, 62, 58, 340, true, 1.0);
  addSpikeUp(xAtTime(beatTime(32)));

  // =========================================================================
  // SECCIÓN 3: PASAJES CRISTALINOS (x: 7,124 .. 16,820 | 15.45s .. 38.0s)
  // =========================================================================
  zones.push({
    x: xAtTime(15.6),
    title: 'PASAJES CRISTALINOS',
    subtitle: 'Formaciones minerales, cascadas y pasajes suspendidos',
  });

  // Irregular geological crystal clusters embedded into walls/floor/ceiling + waterfalls
  const crystalAnchorSpecs: Array<[number, number, number, number, number, boolean]> = [
    [7280, 495, 115, 125, 0, false],
    [7410, 540, 75, 80, 2, false],
    [8120, 72, 130, 120, 1, true],
    [8950, 510, 95, 110, 2, false],
    [9980, 72, 115, 135, 0, true],
    [10650, 485, 130, 135, 1, false],
    [11820, 72, 95, 105, 2, true],
    [12540, 505, 110, 115, 0, false],
    [13620, 72, 125, 125, 1, true],
    [15150, 490, 120, 130, 2, false],
    [16080, 72, 110, 115, 0, true],
  ];
  for (const [cx, cy, cw, ch, cv, inv] of crystalAnchorSpecs) {
    addProp('crystal_cluster', cx, cy, cw, ch, 'mid', { colorVariant: cv, inverted: inv });
  }
  addProp('waterfall', 8520, 72, 105, 548, 'far');
  addProp('waterfall', 12950, 72, 120, 548, 'far');
  addProp('waterfall', 15750, 72, 90, 548, 'far');
  addProp('cavern_arch', 10200, 72, 340, 548, 'far');

  // Beat-synced crystal obstacles (starts at 15.45s drop!)
  addBeatCue(beatTime(34), 'jump');
  addSpikeUp(xAtTime(beatTime(34)) + 115);
  addBeatCue(beatTime(38), 'jump');
  addSpikeUp(xAtTime(beatTime(38)) + 115);

  addBeatCue(beatTime(41), 'switch');
  addSpikeDown(xAtTime(beatTime(43)) + 60, 72, 48, 64);

  // Chasm 1 (9400..9710): Permeable crystal bridge + ceiling switch (cue ahead of takeoff)
  addBeatCue(beatTime(43), 'jump');
  addPlat(9340, 510, 420, 18, 'permeable', 'crystal_ledge');
  addSpikeDown(9530, 72, 48, 60);

  // Multi-height crystal platforms with wall forcing drop-through
  addBeatCue(beatTime(50), 'jump');
  addPlat(10420, 515, 480, 18, 'permeable', 'crystal_ledge');
  addPlat(10820, 410, 540, 18, 'permeable', 'crystal_ledge');
  addPlat(11240, 250, 62, 160, 'solid', 'wall');
  addBeatCue(beatTime(53), 'drop', 410);
  addSpikeUp(11120);

  // Dual-tier crystal step & ceiling spire
  addPlat(12150, 558, 220, 62, 'solid', 'lower_platform');
  addPlat(12150, 445, 220, 18, 'permeable', 'crystal_ledge');
  addSpikeDown(12550, 72, 48, 62);

  // Alternating floor & ceiling Spider cadence
  addBeatCue(beatTime(58), 'switch');
  addSpikeUp(xAtTime(beatTime(58)) + 120);
  addBeatCue(beatTime(61), 'switch', 72);
  addSpikeDown(xAtTime(beatTime(61)) + 120, 72, 48, 66);
  addBeatCue(beatTime(64), 'switch');
  addSpikeUp(xAtTime(beatTime(64)) + 120);

  // Chasm 2 (14250..14560): crystal bridge + mid-air stone block route
  addBeatCue(beatTime(68), 'jump');
  addPlat(14200, 520, 410, 18, 'permeable', 'crystal_ledge');
  addPlat(14300, 345, 220, 38, 'solid', 'obstacle');
  addBeatCue(beatTime(74), 'jump');
  addSpikeUp(15320);
  addRock(16180, 620, 66, 62, 345, true, 1.1);

  // =========================================================================
  // SECCIÓN 4: LA CUEVA DEL SUEÑO (x: 16,820 .. 26,173 | 38.0s .. 59.75s)
  // =========================================================================
  zones.push({
    x: xAtTime(38.2),
    title: 'LA CUEVA DEL SUEÑO',
    subtitle: 'Grutas profundas, cascadas y hongos luminosos',
  });

  addProp('waterfall', 19320, 0, 210, 620, 'far');
  const mushroomSpots: Array<[number, number, number, number, number]> = [
    [17250, 425, 140, 195, 1],
    [17960, 500, 96, 120, 2],
    [18780, 440, 130, 180, 1],
    [20350, 485, 110, 135, 2],
    [22100, 430, 135, 190, 1],
    [23450, 495, 105, 125, 2],
    [24450, 450, 125, 170, 1],
  ];
  for (const [mx, my, mw, mh, mv] of mushroomSpots) {
    addProp('glow_mushroom', mx, my, mw, mh, 'mid', { colorVariant: mv });
  }
  addProp('stalactite_cluster', 17650, 72, 180, 110, 'mid');
  addProp('stalactite_cluster', 21680, 72, 200, 125, 'mid');
  addProp('cavern_arch', 22850, 72, 340, 548, 'far');

  // Mushroom-cap permeable routes
  addBeatCue(beatTime(84), 'jump');
  addPlat(17480, 510, 460, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(17720);
  addPlat(18160, 410, 500, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(18420);

  // Waterfall grotto (skylight ceiling gap 19100..19750 -> stay on floor/mushroom caps)
  addPlat(19200, 520, 520, 20, 'permeable', 'mushroom_cap');
  addBeatCue(beatTime(91), 'jump');
  addSpikeUp(19510);

  // Low natural stone tunnel + mushroom bridge
  addPlat(20220, 72, 540, 130, 'solid', 'wall');
  addBeatCue(beatTime(96), 'jump');
  addSpikeUp(20510);

  // Chasm 3 (21100..21440) with mushroom-cap bridge
  addBeatCue(beatTime(103), 'jump');
  addPlat(21040, 515, 460, 20, 'permeable', 'mushroom_cap');
  addSpikeDown(21260, 72, 48, 58);
  addRock(21780, 620, 64, 60, 345, true, 1.15);

  // Building up to the 57.8s Seismic Rupture
  addBeatCue(beatTime(104), 'jump');
  addSpikeUp(22350);
  addPlat(22950, 515, 440, 20, 'permeable', 'mushroom_cap');
  addBeatCue(beatTime(109), 'drop', 515);
  addSpikeUp(23180);
  addBeatCue(beatTime(112), 'switch');
  addSpikeDown(23850, 72, 50, 66);
  addSpikeUp(24260);
  addRock(24620, 620, 68, 64, 345, true, 1.25);

  // Seismic fissure right at 57.8s break before Burning Roots eruption (59.75s)
  addProp('wall_crack', 25300, 72, 280, 548, 'mid');
  addMagmaCrack(25580, 620, 115);

  // =========================================================================
  // SECCIÓN 5: LAS RAÍCES INCENDIADAS (x: 26,173 .. 44,555 | 59.75s .. 102.5s)
  // =========================================================================
  zones.push({
    x: xAtTime(59.9),
    title: 'LAS RAÍCES INCENDIADAS',
    subtitle: 'Raíces carbonizadas, llamas y derrumbes sísmicos',
  });

  for (let x = 26450; x < 44100; x += 920) {
    addProp('burning_root', x, 72, 210, 390, 'mid', { flipX: (x / 920) % 2 === 0 });
    addProp('wall_crack', x + 410, 100, 190, 360, 'far');
    if (x % 1840 === 0) {
      addProp('stalactite_cluster', x + 220, 72, 165, 105, 'mid');
    }
  }

  // Beat-synced fire beds & root bridges
  addBeatCue(beatTime(132), 'jump');
  addFireBed(26850, 620, 135, 44);
  addBeatCue(beatTime(136), 'switch');
  addSpikeDown(27560, 72, 48, 64);
  addBeatCue(beatTime(140), 'jump');
  addFireBed(28220, 620, 140, 44);

  // Elevated charred root bridge above twin fire beds
  addBeatCue(beatTime(145), 'jump');
  addPlat(29050, 510, 640, 18, 'permeable', 'root_bridge');
  addFireBed(29180, 620, 145, 44);
  addFireBed(29490, 620, 145, 44);
  addBeatCue(beatTime(149), 'switch', 510);
  addSpikeDown(30120, 72, 50, 66);

  // Falling rock & Magma chasm 4 (31300..31640)
  addRock(30750, 620, 66, 62, 345, true, 1.15);
  addBeatCue(beatTime(155), 'switch');
  addSpikeUp(32250);

  // Dual-route burning roots chamber
  addPlat(32950, 515, 580, 18, 'permeable', 'root_bridge');
  addPlat(33360, 410, 580, 18, 'permeable', 'root_bridge');
  addPlat(33810, 235, 64, 175, 'solid', 'wall');
  addFireBed(33140, 620, 140, 44);
  addBeatCue(beatTime(164), 'drop', 410);
  addSpikeUp(34380);

  // Rhythmic fire, magma fissures & stalactite gauntlet
  addMagmaCrack(34700, 620, 110);
  addBeatCue(beatTime(168), 'jump');
  addFireBed(35050, 620, 135, 44);
  addBeatCue(beatTime(171), 'switch');
  addSpikeDown(35650, 72, 48, 66);
  addBeatCue(beatTime(175), 'jump');
  addFireBed(36280, 620, 140, 44);
  addRock(37050, 620, 72, 68, 355, true, 1.3);
  addBeatCue(beatTime(181), 'jump');
  addSpikeUp(37750);
  addSpikeUp(38320);

  // Magma chasm 5 (38800..39140) with permeable root bridge (cue ahead of bridge)
  addBeatCue(beatTime(194), 'jump');
  addPlat(38740, 505, 460, 18, 'permeable', 'root_bridge');
  addSpikeDown(38960, 72, 48, 62);

  // High-energy climax into breakdown
  addBeatCue(beatTime(199), 'jump');
  addFireBed(39750, 620, 145, 44);
  addMagmaCrack(40220, 620, 110);
  addPlat(40550, 320, 250, 44, 'solid', 'obstacle');
  addFireBed(40610, 620, 140, 44);
  addBeatCue(beatTime(206), 'switch');
  addSpikeDown(41420, 72, 50, 68);
  addRock(42150, 620, 68, 64, 345, true, 1.2);
  addBeatCue(beatTime(215), 'jump');
  addFireBed(42860, 620, 140, 44);
  addSpikeUp(43580);
  addSpikeDown(44100, 72, 48, 64);

  // =========================================================================
  // SECCIÓN 6: EL TÚNEL EN COLAPSO (x: 44,555 .. 57,928 | 102.5s .. 133.6s)
  // =========================================================================
  zones.push({
    x: xAtTime(102.7),
    title: 'EL TÚNEL EN COLAPSO',
    subtitle: 'Pasajes excavados y derrumbes sincronizados',
  });

  for (let x = 44700; x < 57600; x += 780) {
    addProp('cavern_arch', x, 72, 280, 548, 'far');
    addProp('wall_crack', x + 310, 78, 190, 440, 'far');
    addProp('burning_root', x + 460, 72, 150, 290, 'mid');
  }

  // Low natural ceiling passage
  addPlat(45000, 72, 760, 122, 'solid', 'wall');
  addBeatCue(beatTime(228), 'jump');
  addSpikeUp(45340);
  addBeatCue(beatTime(232), 'jump');
  addSpikeUp(45980);

  // Triple-mechanic tunnel sequence
  addBeatCue(beatTime(236), 'jump');
  addPlat(46650, 515, 620, 18, 'permeable', 'permeable');
  addFireBed(46840, 620, 140, 44);
  addPlat(47160, 335, 62, 180, 'solid', 'wall');
  addBeatCue(beatTime(239), 'drop', 515);
  addSpikeDown(47760, 72, 48, 66);

  // Tunnel chasm 6 (48600..48960) -> Spider switch BEFORE pit edge + switch back after
  addSpikeUp(48180);
  addBeatCue(beatTime(244), 'switch');
  addBeatCue(beatTime(248), 'switch', 72);
  addSpikeUp(49420);
  addPlat(49720, 558, 200, 62, 'solid', 'lower_platform');

  // Intensifying 116.5s+ falling rock storm
  addRock(50220, 620, 70, 66, 355, true, 1.3);
  addBeatCue(beatTime(254), 'switch');
  addSpikeDown(50920, 72, 50, 66);
  addRock(51620, 620, 72, 68, 355, true, 1.35);
  addBeatCue(beatTime(260), 'jump');
  addFireBed(52340, 620, 145, 44);

  // Stacked permeable shaft (122.5s peak!)
  addPlat(53040, 515, 560, 18, 'permeable', 'permeable');
  addPlat(53420, 410, 560, 18, 'permeable', 'permeable');
  addFireBed(53220, 620, 145, 44);
  addPlat(53880, 235, 62, 175, 'solid', 'wall');
  addSpikeDown(54160, 72, 48, 64);

  // Tunnel chasm 7 (54300..54660): stepping root bridge + mid-air ceiling block
  addBeatCue(beatTime(274), 'jump');
  addPlat(54240, 518, 460, 18, 'permeable', 'root_bridge');
  addPlat(54340, 340, 220, 38, 'solid', 'obstacle');
  addSpikeUp(55220);
  addRock(55980, 620, 70, 66, 355, true, 1.25);
  addBeatCue(beatTime(281), 'jump');
  addFireBed(56680, 620, 145, 44);
  addSpikeDown(57380, 72, 50, 66);

  // =========================================================================
  // SECCIÓN 7: ESCAPE AL EXTERIOR (x: 57,928 .. 70,600 | 133.6s .. 161.5s)
  // =========================================================================
  zones.push({
    x: xAtTime(133.8),
    title: 'ESCAPE AL EXTERIOR',
    subtitle: '¡Corre hacia la luz de la superficie!',
  });

  for (let x = 58200; x < 68600; x += 880) {
    addProp('burning_root', x, 72, 175, 335, 'mid');
    addProp('wall_crack', x + 360, 85, 200, 470, 'far');
  }

  addBeatCue(beatTime(296), 'jump');
  addFireBed(58550, 620, 145, 44);
  addBeatCue(beatTime(300), 'switch');
  addSpikeDown(59260, 72, 50, 68);
  addBeatCue(beatTime(304), 'jump');
  addSpikeUp(59940);
  addRock(60680, 620, 72, 68, 355, true, 1.35);

  addBeatCue(beatTime(310), 'jump');
  addPlat(61340, 515, 560, 18, 'permeable', 'root_bridge');
  addFireBed(61540, 620, 145, 44);
  addSpikeDown(62180, 72, 50, 66);

  // Final chasm 8 (62500..62840) with crystal bridge (cue right before takeoff)
  addBeatCue(beatTime(316), 'jump');
  addPlat(62450, 505, 460, 18, 'permeable', 'crystal_ledge');
  addMagmaCrack(63180, 620, 110);
  addSpikeUp(63540);
  addRock(64280, 620, 72, 68, 355, true, 1.4);
  addBeatCue(beatTime(326), 'jump');
  addFireBed(64980, 620, 145, 44);
  addSpikeDown(65680, 72, 50, 68);
  addSpikeUp(66240);

  // Final chasm 9 (66600..66940) -> ceiling switch across!
  addBeatCue(beatTime(337), 'switch');
  addBeatCue(beatTime(340), 'switch', 72);
  addSpikeUp(67580);
  addSpikeDown(67860, 72, 46, 60);
  addFireBed(68150, 620, 130, 44);

  // Blinding golden daylight shaft at the exterior surface exit!
  addProp('sunbeam', 68850, 0, 1150, 620, 'far');
  addProp('sunbeam', 69250, 0, 900, 620, 'near');
  addProp('ruin_pillar', 68960, 120, 68, 500, 'mid');

  // =========================================================================
  // MUSICAL TIMELINE EVENTS (synchronized to exact Cataclysm_Escape_6d77852c.mp3)
  // =========================================================================
  addMusicEv(0.05, 'HEAVY_IMPACT', 1.0, 0.75);
  addMusicEv(0.65, 'COLLAPSE_BURST', 0.95, 0.55);
  addMusicEv(3.9, 'CRACK_EXPAND', 0.7, 0.45);
  addMusicEv(7.8, 'CAMERA_SHAKE', 0.75, 0.4);
  addMusicEv(11.85, 'COLLAPSE_BURST', 0.85, 0.5);

  // Section 3 Drop: Pasajes Cristalinos (15.45s)
  addMusicEv(15.45, 'SECTION_ZOOM', 1.0, 0.65);
  addMusicEv(15.45, 'LIGHT_PULSE', 0.9, 0.6);
  addMusicEv(20.5, 'LIGHT_PULSE', 0.65, 0.4);
  addMusicEv(24.5, 'LIGHT_PULSE', 0.75, 0.45);
  addMusicEv(34.5, 'CAMERA_SHAKE', 0.55, 0.35);
  addMusicEv(38.0, 'SECTION_ZOOM', 0.9, 0.6);
  addMusicEv(38.0, 'LIGHT_PULSE', 0.85, 0.55);

  // Pre-eruption Seismic Rupture (57.0s - 59.75s)
  addMusicEv(57.0, 'CAMERA_SHAKE', 0.8, 0.45);
  addMusicEv(57.8, 'CRACK_EXPAND', 1.0, 0.75);
  addMusicEv(59.75, 'HEAVY_IMPACT', 1.0, 0.85);
  addMusicEv(59.75, 'SECTION_ZOOM', 1.0, 0.75);
  addMusicEv(59.75, 'FIRE_SURGE', 1.0, 0.9);

  // Burning Roots intensity hits (60s - 102.5s)
  addMusicEv(69.0, 'FIRE_SURGE', 0.75, 0.5);
  addMusicEv(74.5, 'CAMERA_SHAKE', 0.7, 0.4);
  addMusicEv(80.0, 'HEAVY_IMPACT', 0.95, 0.6);
  addMusicEv(80.0, 'FIRE_SURGE', 0.9, 0.6);
  addMusicEv(92.5, 'COLLAPSE_BURST', 0.9, 0.55);
  addMusicEv(99.5, 'CAMERA_SHAKE', 0.75, 0.4);

  // Breakdown -> Collapsing Tunnel (102.5s - 133.6s)
  addMusicEv(102.5, 'SECTION_ZOOM', 0.85, 0.55);
  addMusicEv(102.5, 'CRACK_EXPAND', 0.8, 0.5);
  addMusicEv(116.5, 'CAMERA_SHAKE', 0.8, 0.45);
  addMusicEv(122.5, 'HEAVY_IMPACT', 0.95, 0.6);
  addMusicEv(122.5, 'COLLAPSE_BURST', 0.9, 0.55);

  // Final Climax -> Escape al Exterior (133.6s - 161.3s)
  addMusicEv(133.6, 'HEAVY_IMPACT', 1.0, 0.8);
  addMusicEv(133.6, 'SECTION_ZOOM', 1.0, 0.75);
  addMusicEv(133.6, 'FIRE_SURGE', 0.95, 0.7);
  addMusicEv(141.0, 'CAMERA_SHAKE', 0.8, 0.45);
  addMusicEv(148.35, 'FIRE_SURGE', 0.85, 0.5);
  addMusicEv(151.0, 'COLLAPSE_BURST', 0.95, 0.6);
  addMusicEv(158.5, 'LIGHT_PULSE', 1.0, 0.8);
  addMusicEv(161.3, 'LIGHT_PULSE', 1.0, 1.0);

  return {
    id: 'world-1-el-hogar-derrumbado',
    name: 'Mundo 1: El Hogar Derrumbado',
    musicUrl: WORLD1_MUSIC_URL,
    length: 70600,
    introSpawnX: 245,
    introSpawnY: 582,
    gameplayStartX: START_X,
    gameplayStartY: 582,
    exitX: 69850,
    biomes: BIOMES,
    platforms,
    hazards,
    fallingRocks,
    props,
    beatCues,
    musicTimeline,
    zones,
  };
}

export function createWorld1Instance(): WorldDefinition {
  return buildWorld1();
}
