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
 * Cohesive geological evolution across the 7 regions of World 1:
 * Warm sanctuary of roots & amber glow -> fractured ruins -> mineral crystal passages ->
 * bioluminescent dream cave -> burning subterranean roots -> collapsing stone tunnel -> sunlit escape.
 */
const BIOMES: BiomePalette[] = [
  {
    sectionId: 'HOME',
    name: 'Escena · Estancia Inicial',
    startX: 0,
    bgTop: '#16100C',
    bgBottom: '#2B1F15',
    farSilhouette: '#211811',
    midRock: '#2F2016',
    stoneFill: '#3A281C',
    stoneEdge: '#78964B',
    ambientGlow: 'rgba(245, 194, 92, 0.18)',
    accentColor: '#F59E0B',
    darkness: 0.08,
  },
  {
    sectionId: 'FIRST_COLLAPSE',
    name: 'Sección 2 · El Primer Derrumbe',
    startX: xAtTime(0.0),
    bgTop: '#18120F',
    bgBottom: '#33241B',
    farSilhouette: '#241914',
    midRock: '#31231C',
    stoneFill: '#392B22',
    stoneEdge: '#8C7059',
    ambientGlow: 'rgba(232, 140, 73, 0.16)',
    accentColor: '#E88B49',
    darkness: 0.12,
  },
  {
    sectionId: 'CRYSTAL_PASSAGES',
    name: 'Sección 3 · Pasajes Cristalinos',
    startX: xAtTime(15.45),
    bgTop: '#101220',
    bgBottom: '#1F2038',
    farSilhouette: '#171729',
    midRock: '#23233A',
    stoneFill: '#27293D',
    stoneEdge: '#68B4C4',
    ambientGlow: 'rgba(94, 214, 224, 0.18)',
    accentColor: '#5ED6E0',
    darkness: 0.16,
  },
  {
    sectionId: 'DREAM_CAVE',
    name: 'Sección 4 · La Cueva del Sueño',
    startX: xAtTime(38.0),
    bgTop: '#0C1422',
    bgBottom: '#15253B',
    farSilhouette: '#121D2E',
    midRock: '#1B2940',
    stoneFill: '#212D3F',
    stoneEdge: '#60A5CA',
    ambientGlow: 'rgba(56, 189, 248, 0.2)',
    accentColor: '#7DD3FC',
    darkness: 0.2,
  },
  {
    sectionId: 'BURNING_ROOTS',
    name: 'Sección 5 · Las Raíces Incendiadas',
    startX: xAtTime(59.75),
    bgTop: '#1A0D0A',
    bgBottom: '#3C180E',
    farSilhouette: '#24100C',
    midRock: '#2B130F',
    stoneFill: '#2C1814',
    stoneEdge: '#C2592B',
    ambientGlow: 'rgba(249, 115, 22, 0.24)',
    accentColor: '#FB923C',
    darkness: 0.18,
  },
  {
    sectionId: 'COLLAPSING_TUNNEL',
    name: 'Sección 6 · El Túnel en Colapso',
    startX: xAtTime(102.5),
    bgTop: '#140E0E',
    bgBottom: '#261817',
    farSilhouette: '#1B1212',
    midRock: '#251B1A',
    stoneFill: '#2D2120',
    stoneEdge: '#7C5A52',
    ambientGlow: 'rgba(239, 68, 68, 0.2)',
    accentColor: '#F87171',
    darkness: 0.24,
  },
  {
    sectionId: 'FINAL_ESCAPE',
    name: 'Sección 7 · Escape al Exterior',
    startX: xAtTime(133.6),
    bgTop: '#241A12',
    bgBottom: '#4C331D',
    farSilhouette: '#342316',
    midRock: '#3D2A1B',
    stoneFill: '#3E2E21',
    stoneEdge: '#C29157',
    ambientGlow: 'rgba(251, 191, 36, 0.26)',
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

  const addCueAtX = (x: number, kind: BeatCueMarker['kind'], y = 620) => {
    const timeSec = Math.max(0, (x - START_X) / SPEED);
    beatCues.push({
      id: `cue-${cueId++}`,
      x: Math.round(x),
      y,
      time: timeSec,
      kind,
    });
  };

  const addSpikeUp = (x: number, baseY = 620, width = 46, height = 46) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - height, width, height, kind: 'spike_up' });
  };

  const addSpikeDown = (x: number, topY = 72, width = 46, height = 60) => {
    hazards.push({ id: `h-${hId++}`, x, y: topY, width, height, kind: 'spike_down' });
  };

  const addFireBed = (x: number, baseY = 620, width = 135, height = 44) => {
    hazards.push({
      id: `h-${hId++}`,
      x,
      y: baseY - height,
      width,
      height,
      kind: 'fire_bed',
      intensity: 1,
    });
  };

  const addMagmaCrack = (x: number, baseY = 620, width = 115) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - 12, width, height: 18, kind: 'magma_crack' });
  };

  // Multi-scale collapsing boulders: triggerLeadPx calibrated to 430 px/s (~0.58s telegraph + fall)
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
    [14250, 14560], // Crystal chasm 2 (bridge + overhead obstacle)
    [21100, 21440], // Dream Cave glowing pool chasm (mushroom cap bridge)
    [31300, 31640], // Burning Roots magma chasm (Spider ceiling crossing)
    [38800, 39140], // Burning Roots twin chasm (root bridge)
    [48600, 48960], // Collapsing tunnel pit (Spider ceiling crossing)
    [54300, 54660], // Collapsing tunnel chasm (root bridge + ceiling block)
    [62500, 62840], // Final escape chasm (crystal ledge)
    [66600, 66940], // Final climb chasm (Spider ceiling crossing)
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
    [68900, 70600], // Final exterior sunlight opening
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
  // REGIÓN 1 & 2: ESTANCIA INICIAL & PRIMER DERRUMBE (x: 0 .. 7,124 | 0s .. 15.45s)
  // =========================================================================
  zones.push({
    x: 520,
    title: 'EL HOGAR DERRUMBADO',
    subtitle: 'Escapa del colapso subterráneo',
  });

  // Rich sanctuary architecture matching MP4 opening storyboard
  addProp('sunbeam', 45, 0, 420, 620, 'far');
  addProp('cavern_arch', 360, 72, 260, 548, 'far');
  addProp('home_hollow', 155, 345, 290, 280, 'mid');
  addProp('ruin_pillar', 75, 190, 58, 430, 'far');
  addProp('ruin_pillar', 520, 150, 62, 470, 'far');
  addProp('giant_root', 10, 30, 260, 400, 'mid');
  addProp('giant_root', 395, 50, 230, 370, 'mid', { flipX: true });
  addProp('glow_mushroom', 125, 562, 42, 58, 'mid', { colorVariant: 0 });
  addProp('glow_mushroom', 450, 568, 38, 52, 'mid', { colorVariant: 0 });
  addProp('crystal_cluster', 610, 550, 74, 70, 'mid', { colorVariant: 3 });
  addProp('stone_rubble', 740, 586, 86, 36, 'mid');
  addProp('hanging_vine', 290, 35, 95, 180, 'near');
  addProp('hanging_vine', 515, 30, 80, 150, 'near');

  // Abundant environmental storytelling across First Collapse (900..7050)
  for (let x = 950; x < 7000; x += 480) {
    const idx = Math.round(x / 480);
    if (idx % 3 === 0) addProp('cavern_arch', x, 72, 280, 548, 'far');
    if (idx % 2 === 0) {
      addProp('giant_root', x + 40, 72, 175, 320, 'mid', { flipX: idx % 4 === 0 });
      addProp('stone_rubble', x + 160, 586, 82, 36, 'mid');
    } else {
      addProp('ruin_pillar', x + 70, 220, 64, 400, 'far');
      addProp('wall_crack', x + 190, 110, 165, 290, 'far');
    }
    if (idx % 3 === 1) {
      addProp('stalactite_cluster', x + 120, 72, 165, 96, 'mid');
      addProp('hanging_vine', x + 260, 72, 85, 155, 'near');
    }
    if (idx % 4 === 2) {
      addProp('glow_mushroom', x + 220, 565, 44, 56, 'mid', { colorVariant: 0 });
    }
  }

  // Beat 4: Intro jump over spike
  addBeatCue(beatTime(4), 'jump');
  addSpikeUp(xAtTime(beatTime(4)) + 115);

  // Beat 10: Permeable root bridge + spike underneath (safe top OR jump below)
  addBeatCue(beatTime(10), 'jump');
  addPlat(xAtTime(beatTime(10)) + 90, 515, 520, 18, 'permeable', 'root_bridge');
  addSpikeUp(xAtTime(beatTime(11)) + 95);

  // Beat 17: Introduces Spider Gravity Switch over a solid stone barrier, then return
  addBeatCue(beatTime(17), 'switch');
  addPlat(xAtTime(beatTime(17)) + 165, 542, 88, 78, 'solid', 'obstacle');
  addBeatCue(beatTime(20), 'switch', 72);
  addSpikeDown(xAtTime(beatTime(21)) + 100, 72, 48, 62);

  // Beat 25: Elevated root bridge + Sequence E ambient collapse + telegraphed falling boulder
  addBeatCue(beatTime(25), 'jump');
  addPlat(xAtTime(beatTime(25)) + 95, 515, 460, 18, 'permeable', 'root_bridge');
  addRock(4860, 620, 44, 42, 320, false, 0.85, 0.45);
  addRock(xAtTime(beatTime(29)), 620, 62, 58, 340, true, 1.0);
  addSpikeUp(xAtTime(beatTime(32)));

  // =========================================================================
  // REGIÓN 3: PASAJES CRISTALINOS (x: 7,124 .. 16,820 | 15.45s .. 38.0s)
  // =========================================================================
  zones.push({
    x: xAtTime(15.6),
    title: 'PASAJES CRISTALINOS',
    subtitle: 'Formaciones minerales, cascadas y cambios de gravedad',
  });

  for (let x = 7200; x < 16700; x += 440) {
    const idx = Math.round(x / 440);
    const cv = idx % 3;
    if (idx % 2 === 0) {
      addProp('crystal_cluster', x, 495, 115, 125, 'mid', { colorVariant: cv, inverted: false });
    } else {
      addProp('crystal_cluster', x + 80, 72, 120, 118, 'mid', { colorVariant: cv, inverted: true });
    }
    if (idx % 4 === 0) {
      addProp('cavern_arch', x + 160, 72, 320, 548, 'far');
      addProp('stone_rubble', x + 230, 586, 86, 36, 'mid');
    }
    if (idx % 5 === 2) {
      addProp('waterfall', x + 200, 72, 105, 548, 'far');
      addProp('luminous_pool', x + 150, 592, 200, 32, 'mid');
    }
    if (idx % 3 === 1) {
      addProp('stalactite_cluster', x + 260, 72, 150, 92, 'mid');
    }
  }

  // Drop opening rhythm: twin rhythmic crystal spikes
  addBeatCue(beatTime(34), 'jump');
  addSpikeUp(xAtTime(beatTime(34)) + 115);
  addBeatCue(beatTime(38), 'jump');
  addSpikeUp(xAtTime(beatTime(38)) + 115);

  // Sequence A1: Floor -> Ceiling -> Floor Spider cadence
  addBeatCue(beatTime(41), 'switch');
  addSpikeUp(xAtTime(beatTime(41)) + 145);
  addBeatCue(beatTime(43), 'switch', 72);
  addSpikeDown(xAtTime(beatTime(44)) + 45, 72, 48, 62);

  // Chasm 1 (9400..9710): Elevated crystal ledge across abyss + safe landing runway
  addCueAtX(9220, 'jump');
  addPlat(9320, 510, 480, 18, 'permeable', 'crystal_ledge');
  addSpikeDown(9950, 72, 48, 58);

  // Sequence B1: Permeable trap vs safe drop-through
  // Top platform leads into a solid wall at 11260; safe drop window [10820..11100] lands before floor spike at 11290
  addCueAtX(10300, 'jump');
  addPlat(10420, 515, 520, 18, 'permeable', 'crystal_ledge');
  addPlat(10820, 412, 560, 18, 'permeable', 'crystal_ledge');
  addPlat(11260, 232, 64, 180, 'solid', 'wall');
  addCueAtX(10930, 'drop', 412);
  addSpikeUp(11560);

  // Sequence A2: Rapid Spider surface alternation
  addPlat(11880, 558, 220, 62, 'solid', 'lower_platform');
  addPlat(11880, 448, 220, 18, 'permeable', 'crystal_ledge');
  addCueAtX(12340, 'switch');
  addSpikeUp(12510);
  addCueAtX(12720, 'switch', 72);
  addSpikeDown(12900, 72, 48, 64);
  addCueAtX(13120, 'switch');
  addSpikeUp(13300);
  addCueAtX(13520, 'switch', 72);
  addSpikeDown(13720, 72, 48, 64);

  // Chasm 2 (14250..14560): Crystal ledge + upper solid bridge block
  addCueAtX(14060, 'jump');
  addPlat(14160, 515, 480, 18, 'permeable', 'crystal_ledge');
  addPlat(14300, 325, 220, 38, 'solid', 'obstacle');

  // Late crystal corridor + telegraphed collapse
  addCueAtX(14980, 'jump');
  addSpikeUp(15120);
  addCueAtX(15520, 'switch');
  addSpikeUp(15690);
  addCueAtX(15890, 'switch', 72);
  addRock(16240, 620, 68, 64, 345, true, 1.15);

  // =========================================================================
  // REGIÓN 4: LA CUEVA DEL SUEÑO (x: 16,820 .. 26,173 | 38.0s .. 59.75s)
  // =========================================================================
  zones.push({
    x: xAtTime(38.2),
    title: 'LA CUEVA DEL SUEÑO',
    subtitle: 'Grutas profundas, cascadas y hongos bioluminiscentes',
  });

  addProp('waterfall', 19320, 0, 210, 620, 'far');
  addProp('luminous_pool', 19220, 590, 340, 34, 'mid');

  for (let x = 16950; x < 26000; x += 420) {
    const idx = Math.round(x / 420);
    const mv = idx % 2 === 0 ? 1 : 2;
    if (idx % 2 === 0) {
      addProp('glow_mushroom', x, 435 + (idx % 3) * 26, 130, 185 - (idx % 3) * 26, 'mid', {
        colorVariant: mv,
        flipX: idx % 4 === 0,
      });
    } else {
      addProp('crystal_cluster', x + 90, 515, 92, 105, 'mid', { colorVariant: 2 });
    }
    if (idx % 3 === 1) {
      addProp('stalactite_cluster', x + 60, 72, 185, 110, 'mid');
      addProp('luminous_pool', x + 120, 594, 195, 28, 'mid');
    }
    if (idx % 4 === 0) {
      addProp('cavern_arch', x + 180, 72, 330, 548, 'far');
    }
    if (idx % 3 === 2) {
      addProp('hanging_vine', x + 150, 72, 90, 165, 'near');
    }
  }

  // Bioluminescent mushroom-cap climb & Sequence C1 (Jump -> Drop -> Spider Switch)
  addCueAtX(17360, 'jump');
  addPlat(17480, 512, 460, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(17720);

  // Double-tier mushroom cap -> wall forces drop onto safe floor -> instant switch to ceiling over spike
  addPlat(18080, 414, 540, 20, 'permeable', 'mushroom_cap');
  addPlat(18520, 234, 64, 180, 'solid', 'wall');
  addCueAtX(18240, 'drop', 414);
  addCueAtX(18560, 'switch');
  addSpikeUp(18740);
  addCueAtX(18930, 'switch', 72);

  // Waterfall grotto (ceiling gap 19100..19750 -> mushroom cap route across floor spikes)
  addPlat(19160, 518, 560, 20, 'permeable', 'mushroom_cap');
  addCueAtX(19040, 'jump');
  addSpikeUp(19460);

  // Low stone archway tunnel -> Spider switch rhythm
  addPlat(20160, 72, 540, 128, 'solid', 'wall');
  addCueAtX(20340, 'jump');
  addSpikeUp(20470);

  // Chasm 3 (21100..21440): Mushroom-cap bridge over luminous pool abyss
  addCueAtX(20900, 'jump');
  addPlat(21000, 515, 520, 20, 'permeable', 'mushroom_cap');
  addRock(21780, 620, 64, 60, 345, true, 1.15);

  // Sequence B2 & D1: Mushroom cap drop decision + dual-threat floor/ceiling corridor
  addCueAtX(22200, 'jump');
  addSpikeUp(22340);
  addPlat(22840, 515, 520, 20, 'permeable', 'mushroom_cap');
  addPlat(23260, 335, 62, 180, 'solid', 'wall');
  addCueAtX(22970, 'drop', 515);
  addSpikeUp(23540);

  // Spider alternation into the 57.8s Seismic Rupture
  addCueAtX(23760, 'switch');
  addSpikeUp(23930);
  addCueAtX(24150, 'switch', 72);
  addSpikeDown(24340, 72, 50, 66);
  addRock(24720, 620, 68, 64, 345, true, 1.25);

  // Pre-eruption seismic warning fissure
  addProp('wall_crack', 25300, 72, 280, 548, 'mid');
  addCueAtX(25450, 'jump');
  addMagmaCrack(25590, 620, 115);

  // =========================================================================
  // REGIÓN 5: LAS RAÍCES INCENDIADAS (x: 26,173 .. 44,555 | 59.75s .. 102.5s)
  // =========================================================================
  zones.push({
    x: xAtTime(59.9),
    title: 'LAS RAÍCES INCENDIADAS',
    subtitle: 'Raíces carbonizadas, camas de fuego y derrumbes sísmicos',
  });

  for (let x = 26350; x < 44300; x += 430) {
    const idx = Math.round(x / 430);
    if (idx % 2 === 0) {
      addProp('burning_root', x, 72, 200, 385, 'mid', { flipX: idx % 4 === 0 });
    } else {
      addProp('wall_crack', x + 80, 92, 195, 390, 'far');
      addProp('stone_rubble', x + 150, 586, 86, 36, 'mid');
    }
    if (idx % 3 === 0) {
      addProp('cavern_arch', x + 160, 72, 310, 548, 'far');
    }
    if (idx % 4 === 1) {
      addProp('stalactite_cluster', x + 120, 72, 170, 108, 'mid');
    }
  }

  // Opening eruption drop: fire beds + Spider ceiling relief
  addBeatCue(beatTime(132), 'jump');
  addFireBed(26840, 620, 135, 44);
  addBeatCue(beatTime(136), 'switch');
  addFireBed(27420, 620, 145, 44);
  addSpikeDown(27720, 72, 48, 64);
  addCueAtX(27980, 'switch', 72);

  // Sequence C2: Elevated root bridge -> drop-through past wall -> Spider switch over fire!
  addCueAtX(28880, 'jump');
  addPlat(29000, 510, 620, 18, 'permeable', 'root_bridge');
  addFireBed(29130, 620, 140, 44);
  addPlat(29520, 330, 62, 180, 'solid', 'wall');
  addCueAtX(29320, 'drop', 510);
  addCueAtX(29640, 'switch');
  addFireBed(29820, 620, 145, 44);
  addCueAtX(30080, 'switch', 72);

  // Sequence E1: Double boulder collapse + Magma Chasm 4 (31300..31640) via Spider ceiling crossing!
  addRock(30560, 620, 66, 62, 345, true, 1.15);
  addCueAtX(31050, 'switch');
  addCueAtX(31820, 'switch', 72);
  addSpikeUp(32280);

  // Sequence B3: Dual-route burning roots with trap upper path + safe drop window
  addCueAtX(32820, 'jump');
  addPlat(32940, 515, 620, 18, 'permeable', 'root_bridge');
  addPlat(33340, 410, 600, 18, 'permeable', 'root_bridge');
  addPlat(33810, 230, 64, 180, 'solid', 'wall');
  addFireBed(33120, 620, 140, 44);
  addCueAtX(33540, 'drop', 410);
  addSpikeUp(34240);

  // Sequence A3 & D2: Intense fire + ceiling stalactite alternation (80s impact surge!)
  addMagmaCrack(34680, 620, 115);
  addCueAtX(34940, 'jump');
  addFireBed(35080, 620, 135, 44);
  addCueAtX(35520, 'switch');
  addFireBed(35690, 620, 145, 44);
  addSpikeDown(35960, 72, 48, 62);
  addCueAtX(36140, 'switch', 72);
  addFireBed(36420, 620, 140, 44);

  // Sequence E2: Twin cascading collapse boulders
  addRock(37020, 620, 70, 66, 355, true, 1.25);
  addRock(37540, 620, 68, 64, 355, true, 1.2);
  addCueAtX(37960, 'jump');
  addSpikeUp(38120);

  // Magma chasm 5 (38800..39140) with charred root bridge
  addCueAtX(38580, 'jump');
  addPlat(38700, 505, 540, 18, 'permeable', 'root_bridge');

  // High-energy climax into 102.5s breakdown
  addCueAtX(39620, 'jump');
  addFireBed(39750, 620, 145, 44);
  addMagmaCrack(40220, 620, 110);
  addPlat(40550, 320, 250, 44, 'solid', 'obstacle');
  addFireBed(40610, 620, 140, 44);
  addCueAtX(41160, 'switch');
  addSpikeDown(41420, 72, 50, 66);
  addCueAtX(41680, 'switch', 72);
  addRock(42150, 620, 68, 64, 345, true, 1.2);
  addCueAtX(42720, 'jump');
  addFireBed(42860, 620, 140, 44);
  addSpikeUp(43580);
  addCueAtX(43880, 'switch');
  addSpikeDown(44140, 72, 48, 64);
  addCueAtX(44360, 'switch', 72);

  // =========================================================================
  // REGIÓN 6: EL TÚNEL EN COLAPSO (x: 44,555 .. 57,928 | 102.5s .. 133.6s)
  // =========================================================================
  zones.push({
    x: xAtTime(102.7),
    title: 'EL TÚNEL EN COLAPSO',
    subtitle: 'Pasajes estrechos, derrumbes sincronizados y cambios rápidos',
  });

  for (let x = 44650; x < 57700; x += 410) {
    const idx = Math.round(x / 410);
    if (idx % 2 === 0) {
      addProp('cavern_arch', x, 72, 280, 548, 'far');
      addProp('burning_root', x + 180, 72, 155, 295, 'mid');
    } else {
      addProp('wall_crack', x + 60, 78, 195, 450, 'far');
      addProp('stalactite_cluster', x + 150, 72, 165, 98, 'mid');
      addProp('stone_rubble', x + 220, 586, 86, 36, 'mid');
    }
  }

  // Low natural masonry tunnel corridor
  addPlat(45000, 72, 780, 120, 'solid', 'wall');
  addCueAtX(45200, 'jump');
  addSpikeUp(45340);
  addCueAtX(45840, 'jump');
  addSpikeUp(45980);

  // Sequence C3: Triple-mechanic tunnel showcase (Jump -> Drop -> Spider Switch)
  addCueAtX(46520, 'jump');
  addPlat(46640, 515, 620, 18, 'permeable', 'permeable');
  addFireBed(46800, 620, 135, 44);
  addPlat(47160, 335, 62, 180, 'solid', 'wall');
  addCueAtX(46990, 'drop', 515);
  addCueAtX(47360, 'switch');
  addFireBed(47540, 620, 145, 44);
  addSpikeDown(47800, 72, 48, 64);
  addCueAtX(47980, 'switch', 72);

  // Tunnel chasm 6 (48600..48960) -> Spider switch across pit & switch back
  addSpikeUp(48220);
  addCueAtX(48460, 'switch');
  addCueAtX(49140, 'switch', 72);
  addSpikeUp(49520);
  addPlat(49760, 558, 210, 62, 'solid', 'lower_platform');

  // Sequence E3 + A4: Falling rock storm + dual-threat Spider corridor (116.5s - 122.5s)
  addRock(50240, 620, 70, 66, 355, true, 1.3);
  addCueAtX(50720, 'switch');
  addSpikeUp(50910);
  addCueAtX(51140, 'switch', 72);
  addRock(51620, 620, 72, 68, 355, true, 1.35);
  addCueAtX(52180, 'jump');
  addFireBed(52340, 620, 145, 44);

  // Stacked permeable shaft (122.5s musical peak)
  addCueAtX(52900, 'jump');
  addPlat(53020, 515, 580, 18, 'permeable', 'permeable');
  addPlat(53420, 410, 560, 18, 'permeable', 'permeable');
  addFireBed(53190, 620, 140, 44);
  addPlat(53880, 230, 62, 180, 'solid', 'wall');
  addCueAtX(53610, 'drop', 410);

  // Tunnel chasm 7 (54300..54660): Root bridge + overhead masonry block
  addCueAtX(54100, 'jump');
  addPlat(54200, 518, 540, 18, 'permeable', 'root_bridge');
  addPlat(54330, 330, 240, 38, 'solid', 'obstacle');

  addSpikeUp(55220);
  addRock(55980, 620, 70, 66, 355, true, 1.25);
  addCueAtX(56520, 'jump');
  addFireBed(56680, 620, 145, 44);
  addCueAtX(57140, 'switch');
  addSpikeDown(57420, 72, 50, 64);
  addCueAtX(57680, 'switch', 72);

  // =========================================================================
  // REGIÓN 7: ESCAPE AL EXTERIOR (x: 57,928 .. 70,600 | 133.6s .. 161.5s)
  // =========================================================================
  zones.push({
    x: xAtTime(133.8),
    title: 'ESCAPE AL EXTERIOR',
    subtitle: '¡Corre hacia la luz de la superficie!',
  });

  for (let x = 58100; x < 68750; x += 440) {
    const idx = Math.round(x / 440);
    if (idx % 2 === 0) {
      addProp('burning_root', x, 72, 175, 335, 'mid', { flipX: idx % 4 === 0 });
      addProp('ruin_pillar', x + 220, 180, 62, 440, 'far');
    } else {
      addProp('wall_crack', x + 80, 85, 200, 470, 'far');
      addProp('cavern_arch', x + 190, 72, 290, 548, 'far');
      addProp('stone_rubble', x + 240, 586, 86, 36, 'mid');
    }
  }

  // Sequence F: High-stakes final gauntlet!
  addBeatCue(beatTime(296), 'jump');
  addFireBed(58550, 620, 145, 44);
  addCueAtX(59040, 'switch');
  addFireBed(59220, 620, 145, 44);
  addSpikeDown(59520, 72, 48, 64);
  addCueAtX(59700, 'switch', 72);
  addSpikeUp(60040);
  addRock(60680, 620, 72, 68, 355, true, 1.35);

  // Final Jump + Drop + Switch triple combo
  addCueAtX(61200, 'jump');
  addPlat(61320, 515, 580, 18, 'permeable', 'root_bridge');
  addFireBed(61420, 620, 130, 44);
  addPlat(61820, 335, 62, 180, 'solid', 'wall');
  addCueAtX(61670, 'drop', 515);
  addCueAtX(62040, 'switch');
  addSpikeDown(62220, 72, 48, 62);
  addCueAtX(62340, 'switch', 72);

  // Final chasm 8 (62500..62840) with glowing crystal ledge
  addCueAtX(62360, 'jump');
  addPlat(62400, 505, 540, 18, 'permeable', 'crystal_ledge');

  addMagmaCrack(63180, 620, 110);
  addSpikeUp(63560);
  addRock(64280, 620, 72, 68, 355, true, 1.4);
  addCueAtX(64820, 'jump');
  addFireBed(64980, 620, 145, 44);
  addCueAtX(65460, 'switch');
  addSpikeDown(65720, 72, 50, 64);
  addCueAtX(65940, 'switch', 72);
  addSpikeUp(66240);

  // Final chasm 9 (66600..66940) -> Spider ceiling crossing!
  addCueAtX(66460, 'switch');
  addCueAtX(67080, 'switch', 72);
  addSpikeUp(67580);
  addCueAtX(67800, 'switch');
  addSpikeDown(67980, 72, 46, 60);
  addCueAtX(68140, 'switch', 72);
  addFireBed(68380, 620, 130, 44);

  // Blinding golden daylight rays & stone masonry archway at the exterior exit (MP4 final frame)
  addProp('sunbeam', 68850, 0, 1150, 620, 'far');
  addProp('sunbeam', 69250, 0, 900, 620, 'near');
  addProp('ruin_pillar', 68960, 120, 68, 500, 'mid');

  // =========================================================================
  // MUSICAL TIMELINE EVENTS (synchronized to Cataclysm_Escape_6d77852c.mp3)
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
