import type { LevelDefinition } from './types';

export const PROTOTYPE_STAGE: LevelDefinition = {
  id: 'stage-1-prototype',
  name: 'Sección de Prueba — Etapa 1',
  length: 5300,
  spawnX: 110,
  spawnY: 582,
  zones: [
    {
      x: 100,
      title: 'ZONA 1 · DESPLAZAMIENTO Y CONTROLES',
      subtitle: 'Toque: cambio instantáneo · Arriba: salto · Abajo: atravesar',
    },
    {
      x: 980,
      title: 'ZONA 2 · OBSTÁCULOS Y ESTRUCTURAS SÓLIDAS',
      subtitle: 'Colisiones sólidas en suelo, techo y bloque suspendido',
    },
    {
      x: 2040,
      title: 'ZONA 3 · PLATAFORMAS PERMEABLES Y RUTA INFERIOR',
      subtitle: 'Desliza hacia abajo sobre plataformas ámbar para descender',
    },
    {
      x: 3260,
      title: 'ZONA 4 · VALIDACIÓN DE SUPERFICIES',
      subtitle: 'Sin techo válido el cambio se bloquea · Cruza el foso por el techo',
    },
    {
      x: 4280,
      title: 'ZONA 5 · CIRCUITO COMBINADO',
      subtitle: 'Encadena saltos, descensos y cambios instantáneos',
    },
  ],
  platforms: [
    // --- BASE SOLID CEILINGS (with intentional open gap in Zone 4: 3250..3660) ---
    { id: 'ceil-1', x: 0, y: 0, width: 3250, height: 72, surface: 'solid', kind: 'ceiling' },
    { id: 'ceil-2', x: 3660, y: 0, width: 1640, height: 72, surface: 'solid', kind: 'ceiling' },

    // --- BASE SOLID FLOORS (with intentional pit in Zone 4: 3760..4080) ---
    { id: 'floor-1', x: 0, y: 620, width: 3760, height: 100, surface: 'solid', kind: 'floor' },
    { id: 'floor-2', x: 4080, y: 620, width: 1220, height: 100, surface: 'solid', kind: 'floor' },

    // --- ZONE 1: Starter guide permeable ledge (easy jump & drop-through test) ---
    { id: 'z1-perm-1', x: 540, y: 525, width: 260, height: 18, surface: 'permeable', kind: 'permeable' },

    // --- ZONE 2: Solid obstacles, hanging wall, and mid-air solid block ---
    { id: 'z2-obs-floor', x: 1080, y: 545, width: 68, height: 75, surface: 'solid', kind: 'obstacle' },
    { id: 'z2-wall-ceil', x: 1420, y: 72, width: 76, height: 135, surface: 'solid', kind: 'wall' },
    { id: 'z2-solid-mid', x: 1700, y: 310, width: 240, height: 48, surface: 'solid', kind: 'wall' },

    // --- ZONE 3: Permeable multi-tier routes & lower platform ---
    { id: 'z3-perm-mid', x: 2060, y: 520, width: 470, height: 18, surface: 'permeable', kind: 'permeable' },
    { id: 'z3-perm-high', x: 2380, y: 415, width: 510, height: 18, surface: 'permeable', kind: 'permeable' },
    // Solid wall sitting on top of z3-perm-high: forces drop-through to lower route or ceiling switch
    { id: 'z3-wall-upper', x: 2770, y: 245, width: 58, height: 170, surface: 'solid', kind: 'wall' },
    // Lower solid platform step + upper permeable bridge
    { id: 'z3-lower-plat', x: 2920, y: 552, width: 250, height: 68, surface: 'solid', kind: 'lower_platform' },
    { id: 'z3-perm-exit', x: 2920, y: 440, width: 250, height: 18, surface: 'permeable', kind: 'permeable' },

    // --- ZONE 4: Open ceiling protection test (3250..3660) + Floor pit traversal (3760..4080) ---
    // Small solid anchor block after pit if player jumps low
    { id: 'z4-obs-post', x: 4150, y: 558, width: 56, height: 62, surface: 'solid', kind: 'obstacle' },

    // --- ZONE 5: Combined rhythm gauntlet ---
    { id: 'z5-perm-1', x: 4350, y: 520, width: 300, height: 18, surface: 'permeable', kind: 'permeable' },
    { id: 'z5-obs-floor', x: 4510, y: 552, width: 62, height: 68, surface: 'solid', kind: 'obstacle' },
    { id: 'z5-wall-ceil', x: 4760, y: 72, width: 72, height: 140, surface: 'solid', kind: 'wall' },
    { id: 'z5-solid-mid', x: 4950, y: 340, width: 190, height: 40, surface: 'solid', kind: 'wall' },
  ],
};
