import type {
  AmbientProp,
  BiomePalette,
  FallingRock,
  Hazard,
  MusicTimelineEvent,
  Platform,
  WorldDefinition,
  ZoneMarker,
} from './types';

export const WORLD1_MUSIC_URL = '/assets/aistudio/Cataclysm_Escape_6d77852c.mp3';

const BIOMES: BiomePalette[] = [
  {
    sectionId: 'HOME',
    name: 'Sección 1 · Estancia Inicial',
    startX: 0,
    bgTop: '#1A1612',
    bgBottom: '#2B2218',
    farSilhouette: '#261E16',
    stoneFill: '#352A20',
    stoneEdge: '#735B43',
    ambientGlow: 'rgba(245, 194, 92, 0.16)',
    accentColor: '#E8A849',
  },
  {
    sectionId: 'FIRST_COLLAPSE',
    name: 'Sección 2 · El Primer Derrumbe',
    startX: 850,
    bgTop: '#1A1514',
    bgBottom: '#2C1F1A',
    farSilhouette: '#251B18',
    stoneFill: '#322622',
    stoneEdge: '#705446',
    ambientGlow: 'rgba(232, 140, 73, 0.14)',
    accentColor: '#E88B49',
  },
  {
    sectionId: 'CRYSTAL_PASSAGES',
    name: 'Sección 3 · Pasajes Cristalinos',
    startX: 4818,
    bgTop: '#0F1326',
    bgBottom: '#1B1F3B',
    farSilhouette: '#161A33',
    stoneFill: '#232842',
    stoneEdge: '#5E72A8',
    ambientGlow: 'rgba(94, 214, 224, 0.16)',
    accentColor: '#5ED6E0',
  },
  {
    sectionId: 'DREAM_CAVE',
    name: 'Sección 4 · La Cueva del Sueño',
    startX: 11470,
    bgTop: '#0B1829',
    bgBottom: '#162842',
    farSilhouette: '#102036',
    stoneFill: '#1D2F45',
    stoneEdge: '#4B86A8',
    ambientGlow: 'rgba(56, 189, 248, 0.18)',
    accentColor: '#7DD3FC',
  },
  {
    sectionId: 'BURNING_ROOTS',
    name: 'Sección 5 · Las Raíces Incendiadas',
    startX: 17886,
    bgTop: '#190E0C',
    bgBottom: '#2D140E',
    farSilhouette: '#24110D',
    stoneFill: '#2B1B18',
    stoneEdge: '#80412B',
    ambientGlow: 'rgba(249, 115, 22, 0.22)',
    accentColor: '#FB923C',
  },
  {
    sectionId: 'COLLAPSING_TUNNEL',
    name: 'Sección 6 · El Túnel en Colapso',
    startX: 30498,
    bgTop: '#140D0E',
    bgBottom: '#241414',
    farSilhouette: '#1D1213',
    stoneFill: '#261D1E',
    stoneEdge: '#6E4842',
    ambientGlow: 'rgba(239, 68, 68, 0.18)',
    accentColor: '#F87171',
  },
  {
    sectionId: 'FINAL_ESCAPE',
    name: 'Sección 7 · Escape al Exterior',
    startX: 39672,
    bgTop: '#1F1612',
    bgBottom: '#3D2718',
    farSilhouette: '#2E1E16',
    stoneFill: '#33251D',
    stoneEdge: '#A6784B',
    ambientGlow: 'rgba(251, 191, 36, 0.24)',
    accentColor: '#FBBF24',
  },
];

function buildWorld1(): WorldDefinition {
  const platforms: Platform[] = [];
  const hazards: Hazard[] = [];
  const fallingRocks: FallingRock[] = [];
  const props: AmbientProp[] = [];
  const musicTimeline: MusicTimelineEvent[] = [];
  const zones: ZoneMarker[] = [];

  let pId = 1;
  let hId = 1;
  let rId = 1;
  let propId = 1;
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

  const addSpikeUp = (x: number, baseY = 620, width = 42, height = 46) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - height, width, height, kind: 'spike_up' });
  };

  const addSpikeDown = (x: number, topY = 72, width = 44, height = 56) => {
    hazards.push({ id: `h-${hId++}`, x, y: topY, width, height, kind: 'spike_down' });
  };

  const addFireBed = (x: number, baseY = 620, width = 115, height = 44) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - height, width, height, kind: 'fire_bed', intensity: 1 });
  };

  const addMagmaCrack = (x: number, baseY = 620, width = 110) => {
    hazards.push({ id: `h-${hId++}`, x, y: baseY - 12, width, height: 18, kind: 'magma_crack' });
  };

  const addRock = (
    x: number,
    targetY: number,
    width: number,
    height: number,
    triggerLeadPx: number,
    lethal: boolean,
    startY = 68,
    telegraphDuration = 0.62
  ) => {
    fallingRocks.push({
      id: `r-${rId++}`,
      x,
      y: startY,
      startY,
      targetY,
      width,
      height,
      vy: 0,
      rotation: 0,
      rotSpeed: lethal ? 1.8 : 2.6,
      triggerX: x - triggerLeadPx,
      telegraphDuration,
      telegraphTimer: 0,
      state: 'idle',
      lethal,
      settled: false,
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

  // =========================================================================
  // CONTINUOUS FLOOR & CEILING ARCHITECTURE (with intentional gaps/pits)
  // =========================================================================
  // Floor segments (y = 620, h = 100) with designed pits/magma chasms
  const floorGaps: Array<[number, number]> = [
    [6550, 6820],   // Crystal chasm (ceiling traversal or jump over crystal bridge)
    [9850, 10120],  // Crystal drop chasm
    [14650, 14950], // Dream Cave glowing pool chasm
    [21400, 21720], // Burning Roots magma chasm
    [26400, 26720], // Burning Roots twin chasm
    [33200, 33540], // Collapsing tunnel pit
    [37200, 37540], // Collapsing tunnel chasm
    [42900, 43220], // Final escape chasm
    [45650, 45960], // Final climb chasm
  ];

  let cursor = 0;
  for (const [gapStart, gapEnd] of floorGaps) {
    addPlat(cursor, 620, gapStart - cursor, 100, 'solid', 'floor');
    cursor = gapEnd;
  }
  addPlat(cursor, 620, 48200 - cursor, 100, 'solid', 'floor');

  // Ceiling segments (y = 0, h = 72) with intentional skylight openings
  const ceilingGaps: Array<[number, number]> = [
    [0, 360],       // Home sunbeam skylight
    [13100, 13650], // Dream Cave waterfall shaft
    [46850, 48200], // Final exterior sunlight opening!
  ];

  cursor = 0;
  for (const [gapStart, gapEnd] of ceilingGaps) {
    if (gapStart > cursor) {
      addPlat(cursor, 0, gapStart - cursor, 72, 'solid', 'ceiling');
    }
    cursor = gapEnd;
  }
  if (cursor < 48200) {
    addPlat(cursor, 0, 48200 - cursor, 72, 'solid', 'ceiling');
  }

  // =========================================================================
  // SECCIÓN 1 & 2: ESTANCIA INICIAL & EL PRIMER DERRUMBE (x: 0 .. 4818 | 0..15.45s)
  // =========================================================================
  zones.push({
    x: 420,
    title: 'EL HOGAR DERRUMBADO',
    subtitle: 'Escapa del colapso subterráneo',
  });

  // Cozy home sanctuary props
  addProp('sunbeam', 40, 0, 340, 620, 'far');
  addProp('home_hollow', 135, 360, 260, 265, 'mid');
  addProp('ruin_pillar', 90, 220, 54, 400, 'far');
  addProp('ruin_pillar', 450, 180, 58, 440, 'far');
  addProp('giant_root', 20, 40, 240, 380, 'mid');
  addProp('giant_root', 330, 60, 210, 350, 'mid', { flipX: true });
  addProp('glow_mushroom', 110, 566, 38, 54, 'mid', { colorVariant: 0 });
  addProp('glow_mushroom', 395, 572, 34, 48, 'mid', { colorVariant: 0 });
  addProp('hanging_vine', 270, 50, 90, 170, 'near');

  // Introductory obstacles (gentle learning ramp)
  // 1. Simple single floor spike (x=1040 -> ~2.6s)
  addSpikeUp(1040);
  addProp('wall_crack', 920, 150, 140, 240, 'far');

  // 2. First permeable root bridge (teach Jump Up + Swipe Down)
  addPlat(1550, 515, 390, 18, 'permeable', 'root_bridge');
  addSpikeUp(1790); // safe if you stay on upper root bridge, or jump if on lower floor!
  addProp('giant_root', 1530, 72, 160, 290, 'far');

  // 3. First ceiling switch cue: low obstacle block + clear ceiling
  addPlat(2320, 545, 76, 75, 'solid', 'obstacle');
  addSpikeDown(2820, 72, 46, 62); // encourages switching back down!

  // 4. Elevated stone step + permeable ledge
  addPlat(3260, 515, 360, 18, 'permeable', 'root_bridge');
  addProp('ruin_pillar', 3200, 72, 56, 548, 'far');
  addProp('wall_crack', 3450, 180, 160, 280, 'far');

  // 5. First telegraphed falling rock (non-unfair, wide sightline)
  addRock(3960, 620, 54, 52, 235, true);
  addSpikeUp(4420);

  // =========================================================================
  // SECCIÓN 3: PASAJES CRISTALINOS (x: 4818 .. 11470 | 15.45s..38.0s)
  // =========================================================================
  zones.push({
    x: 4860,
    title: 'PASAJES CRISTALINOS',
    subtitle: 'Cristales afilados y puentes suspendidos',
  });

  // Rich crystal props & cascading waterfalls
  for (let x = 4900; x < 11300; x += 620) {
    const idx = Math.floor(x / 620);
    addProp('crystal_cluster', x, 495, 110, 125, 'mid', { colorVariant: idx % 3 });
    addProp('crystal_cluster', x + 290, 72, 100, 115, 'mid', {
      colorVariant: (idx + 1) % 3,
      inverted: true,
    });
  }
  addProp('waterfall', 5850, 72, 95, 548, 'far');
  addProp('waterfall', 8850, 72, 110, 548, 'far');
  addProp('waterfall', 10750, 72, 85, 548, 'far');

  // Rhythmic crystal corridor obstacles
  addSpikeUp(5180);
  addSpikeUp(5640);
  addSpikeDown(6020, 72, 46, 62);

  // Chasm 1 (6550..6820): Crystal permeable bridge over chasm OR ceiling switch!
  addPlat(6510, 510, 350, 18, 'permeable', 'crystal_ledge');
  addSpikeDown(6660, 72, 48, 60);

  // Multi-height crystal platforms
  addPlat(7180, 515, 380, 18, 'permeable', 'crystal_ledge');
  addPlat(7460, 410, 420, 18, 'permeable', 'crystal_ledge');
  addPlat(7760, 260, 54, 150, 'solid', 'wall'); // forces drop-through to lower route or ceiling!
  addSpikeUp(7680);

  // Alternating floor & ceiling spikes (Spider-mode cadence)
  addSpikeUp(8280);
  addSpikeDown(8620, 72, 46, 66);
  addSpikeUp(8980);
  addSpikeDown(9320, 72, 46, 66);

  // Chasm 2 (9850..10120) with ceiling route + mid-air solid crystal anchor
  addPlat(9910, 340, 170, 40, 'solid', 'obstacle');
  addSpikeUp(10460);
  addRock(10980, 620, 56, 54, 240, true);

  // =========================================================================
  // SECCIÓN 4: LA CUEVA DEL SUEÑO (x: 11470 .. 17886 | 38.0s..59.75s)
  // =========================================================================
  zones.push({
    x: 11520,
    title: 'LA CUEVA DEL SUEÑO',
    subtitle: 'Hongos luminosos y cascadas subterráneas',
  });

  // Giant glowing mushrooms & central waterfall grotto
  addProp('waterfall', 13260, 0, 180, 620, 'far');
  for (let x = 11650; x < 17100; x += 580) {
    addProp('glow_mushroom', x, 430, 130, 190, 'far', { colorVariant: 1 });
    addProp('glow_mushroom', x + 280, 495, 95, 125, 'mid', { colorVariant: 2 });
  }

  // Permeable mushroom-cap platforms!
  addPlat(11920, 510, 320, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(12060);
  addPlat(12480, 410, 360, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(12640);

  // Waterfall grotto (ceiling has skylight 13100..13650 -> stay on floor/mushroom caps!)
  addPlat(13180, 520, 420, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(13420);

  // Low stone passage + lower/upper mushroom split
  addPlat(14020, 72, 420, 130, 'solid', 'wall'); // low ceiling tunnel
  addSpikeUp(14220);

  // Chasm 3 (14650..14950) with mushroom-cap bridge
  addPlat(14600, 515, 390, 20, 'permeable', 'mushroom_cap');
  addSpikeDown(14770, 72, 46, 58);

  // Approaching the 57.8s Seismic Rupture!
  addSpikeUp(15380);
  addPlat(15760, 515, 360, 20, 'permeable', 'mushroom_cap');
  addSpikeUp(15930);
  addSpikeDown(16350, 72, 48, 66);
  addRock(16850, 620, 58, 56, 240, true);

  // Dramatic 57.8s fissure crack right before Burning Roots drop (59.75s)
  addProp('wall_crack', 17300, 72, 260, 548, 'mid');
  addMagmaCrack(17480, 620, 95);

  // =========================================================================
  // SECCIÓN 5: LAS RAÍCES INCENDIADAS (x: 17886 .. 30498 | 59.75s..102.5s)
  // =========================================================================
  zones.push({
    x: 17930,
    title: 'LAS RAÍCES INCENDIADAS',
    subtitle: 'Fuego, brasas y raíces colapsando',
  });

  // Giant burning roots & magma wall cracks throughout Section 5
  for (let x = 18050; x < 30200; x += 680) {
    addProp('burning_root', x, 72, 190, 370, 'mid', { flipX: (x / 680) % 2 === 0 });
    addProp('wall_crack', x + 310, 120, 170, 320, 'far');
  }

  // First fire bed! (clear 115px width)
  addFireBed(18380, 620, 115, 44);
  addSpikeDown(18850, 72, 46, 62);
  addFireBed(19280, 620, 120, 44);

  // Permeable charred root bridge above fire beds
  addPlat(19820, 510, 480, 18, 'permeable', 'root_bridge');
  addFireBed(19920, 620, 130, 44);
  addFireBed(20140, 620, 130, 44);
  addSpikeDown(20580, 72, 48, 64);

  // Falling rock + magma crack combo
  addRock(20950, 620, 58, 56, 240, true);
  // Magma chasm 4 (21400..21720) -> solid ceiling overhead!
  addSpikeUp(22050);

  // Dual-route burning roots chamber
  addPlat(22450, 515, 440, 18, 'permeable', 'root_bridge');
  addPlat(22760, 410, 440, 18, 'permeable', 'root_bridge');
  addPlat(23080, 240, 56, 170, 'solid', 'wall'); // blocks upper bridge -> drop down!
  addFireBed(22580, 620, 125, 44);
  addSpikeUp(23440);

  // Rhythmic fire & stalactite gauntlet
  addFireBed(23880, 620, 120, 44);
  addSpikeDown(24260, 72, 46, 64);
  addFireBed(24640, 620, 120, 44);
  addRock(25140, 620, 60, 58, 245, true);
  addSpikeUp(25640);
  addSpikeUp(26020);

  // Magma chasm 5 (26400..26720) with upper permeable root bridge
  addPlat(26360, 505, 390, 18, 'permeable', 'root_bridge');
  addSpikeDown(26530, 72, 46, 60);

  // High-energy 85–102s sequence
  addFireBed(27120, 620, 125, 44);
  addPlat(27620, 320, 210, 44, 'solid', 'obstacle');
  addFireBed(27660, 620, 130, 44);
  addSpikeDown(28240, 72, 48, 66);
  addRock(28740, 620, 58, 56, 240, true);
  addFireBed(29220, 620, 125, 44);
  addSpikeUp(29720);
  addSpikeDown(30100, 72, 46, 62);

  // =========================================================================
  // SECCIÓN 6: EL TÚNEL EN COLAPSO (x: 30498 .. 39672 | 102.5s..133.6s)
  // =========================================================================
  zones.push({
    x: 30540,
    title: 'EL TÚNEL EN COLAPSO',
    subtitle: 'Derrumbes, pasajes estrechos y precisión rítmica',
  });

  for (let x = 30600; x < 39400; x += 560) {
    addProp('ruin_pillar', x, 72, 54, 548, 'far');
    addProp('wall_crack', x + 240, 80, 180, 440, 'far');
    addProp('burning_root', x + 360, 72, 140, 280, 'mid');
  }

  // Breakdown tension: low ceiling corridors & rhythmic spikes
  addPlat(30820, 72, 540, 120, 'solid', 'wall');
  addSpikeUp(31050);
  addSpikeUp(31490);

  // Triple-mechanic sequence 1
  addPlat(31920, 515, 460, 18, 'permeable', 'permeable');
  addFireBed(32040, 620, 120, 44);
  addPlat(32290, 340, 56, 175, 'solid', 'wall'); // drop down or switch ceiling!
  addSpikeDown(32680, 72, 46, 66);

  // Tunnel pit 6 (33200..33540)
  addSpikeUp(32960);
  addSpikeUp(33780);

  // Intensifying 116.5s+ falling rock storm (spaced cleanly for jumps/switches)
  addRock(34280, 620, 58, 56, 245, true);
  addSpikeDown(34720, 72, 48, 66);
  addRock(35180, 620, 60, 58, 245, true);
  addFireBed(35650, 620, 125, 44);

  // Stacked permeable escape shafts (122.5s peak!)
  addPlat(36140, 515, 420, 18, 'permeable', 'permeable');
  addPlat(36420, 410, 420, 18, 'permeable', 'permeable');
  addFireBed(36260, 620, 125, 44);
  addPlat(36760, 240, 56, 170, 'solid', 'wall');
  addSpikeDown(37020, 72, 46, 64);

  // Tunnel pit 7 (37200..37540)
  addPlat(37220, 350, 180, 40, 'solid', 'obstacle');
  addSpikeUp(37820);
  addRock(38280, 620, 58, 56, 245, true);
  addFireBed(38740, 620, 125, 44);
  addSpikeDown(39180, 72, 48, 66);

  // =========================================================================
  // SECCIÓN 7: EL ÚLTIMO TRAMO — ESCAPE AL EXTERIOR (x: 39672 .. 48100 | 133.6s..161.5s)
  // =========================================================================
  zones.push({
    x: 39720,
    title: 'ESCAPE AL EXTERIOR',
    subtitle: '¡Hacia la luz de la superficie!',
  });

  // Final climax obstacles & intensifying daylight toward x=46850+
  for (let x = 39900; x < 46700; x += 640) {
    addProp('burning_root', x, 72, 160, 330, 'mid');
    addProp('wall_crack', x + 280, 90, 190, 460, 'far');
  }

  addFireBed(40080, 620, 125, 44);
  addSpikeDown(40520, 72, 48, 68);
  addSpikeUp(40940);
  addRock(41420, 620, 60, 58, 245, true);

  addPlat(41880, 515, 440, 18, 'permeable', 'root_bridge');
  addFireBed(42020, 620, 125, 44);
  addSpikeDown(42540, 72, 48, 66);

  // Final chasm 8 (42900..43220) with mid-air permeable crystal bridge
  addPlat(42860, 505, 400, 18, 'permeable', 'crystal_ledge');
  addSpikeUp(43560);
  addRock(44040, 620, 60, 58, 245, true);
  addFireBed(44520, 620, 125, 44);
  addSpikeDown(44960, 72, 48, 68);
  addSpikeUp(45340);

  // Final chasm 9 (45650..45960) -> ceiling switch across!
  addSpikeUp(46280);
  addFireBed(46620, 620, 110, 44);

  // Blinding warm daylight shaft at the exterior exit!
  addProp('sunbeam', 46850, 0, 950, 620, 'far');
  addProp('sunbeam', 47150, 0, 750, 620, 'near');
  addProp('ruin_pillar', 46900, 120, 64, 500, 'mid');

  // =========================================================================
  // MUSICAL TIMELINE EVENTS (synchronized to real timestamps of Cataclysm_Escape_6d77852c.mp3)
  // =========================================================================
  // Opening impact & rising hits (0s - 15.45s)
  addMusicEv(0.05, 'COLLAPSE_BURST', 1.0, 0.7);
  addMusicEv(0.65, 'CAMERA_SHAKE', 0.85, 0.45);
  addMusicEv(3.90, 'CRACK_EXPAND', 0.65, 0.4);
  addMusicEv(7.80, 'CAMERA_SHAKE', 0.7, 0.4);
  addMusicEv(11.85, 'COLLAPSE_BURST', 0.8, 0.5);

  // Section 3 drop: Pasajes Cristalinos (15.45s)
  addMusicEv(15.45, 'LIGHT_PULSE', 0.9, 0.6);
  addMusicEv(15.45, 'CAMERA_SHAKE', 0.6, 0.35);
  addMusicEv(20.50, 'LIGHT_PULSE', 0.6, 0.4);
  addMusicEv(24.50, 'LIGHT_PULSE', 0.7, 0.4);
  addMusicEv(34.50, 'CAMERA_SHAKE', 0.5, 0.35);
  addMusicEv(38.00, 'LIGHT_PULSE', 0.8, 0.55); // Dream Cave transition

  // Pre-eruption climax & silence break (57.0s - 59.75s)
  addMusicEv(57.00, 'CAMERA_SHAKE', 0.75, 0.45);
  addMusicEv(57.80, 'CRACK_EXPAND', 1.0, 0.7);
  addMusicEv(59.75, 'COLLAPSE_BURST', 1.0, 0.8); // Massive drop -> Burning Roots!
  addMusicEv(59.75, 'FIRE_SURGE', 1.0, 0.9);
  addMusicEv(59.75, 'CAMERA_SHAKE', 0.95, 0.55);

  // Burning Roots intensity hits (60s - 102.5s)
  addMusicEv(69.00, 'FIRE_SURGE', 0.75, 0.5);
  addMusicEv(74.50, 'CAMERA_SHAKE', 0.65, 0.4);
  addMusicEv(80.00, 'FIRE_SURGE', 0.9, 0.6);
  addMusicEv(80.00, 'CAMERA_SHAKE', 0.75, 0.45);
  addMusicEv(92.50, 'COLLAPSE_BURST', 0.85, 0.5);
  addMusicEv(99.50, 'CAMERA_SHAKE', 0.7, 0.4);

  // Breakdown -> Collapsing Tunnel (102.5s - 133.6s)
  addMusicEv(102.50, 'CRACK_EXPAND', 0.75, 0.5);
  addMusicEv(116.50, 'CAMERA_SHAKE', 0.75, 0.45);
  addMusicEv(122.50, 'COLLAPSE_BURST', 0.9, 0.55);
  addMusicEv(122.50, 'CAMERA_SHAKE', 0.8, 0.45);

  // Final Climax -> Escape al Exterior (133.6s - 161.3s)
  addMusicEv(133.60, 'COLLAPSE_BURST', 1.0, 0.75);
  addMusicEv(133.60, 'FIRE_SURGE', 0.95, 0.7);
  addMusicEv(133.60, 'CAMERA_SHAKE', 0.95, 0.55);
  addMusicEv(141.00, 'CAMERA_SHAKE', 0.75, 0.4);
  addMusicEv(148.35, 'FIRE_SURGE', 0.85, 0.5);
  addMusicEv(151.00, 'COLLAPSE_BURST', 0.9, 0.55);
  addMusicEv(158.50, 'LIGHT_PULSE', 1.0, 0.8);
  addMusicEv(161.30, 'LIGHT_PULSE', 1.0, 1.0);

  return {
    id: 'world-1-el-hogar-derrumbado',
    name: 'Mundo 1: El Hogar Derrumbado',
    musicUrl: WORLD1_MUSIC_URL,
    length: 48200,
    introSpawnX: 215,
    introSpawnY: 582,
    gameplayStartX: 260,
    gameplayStartY: 582,
    exitX: 47550,
    biomes: BIOMES,
    platforms,
    hazards,
    fallingRocks,
    props,
    musicTimeline,
    zones,
  };
}

export function createWorld1Instance(): WorldDefinition {
  return buildWorld1();
}
