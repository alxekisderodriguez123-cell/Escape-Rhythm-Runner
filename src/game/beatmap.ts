export interface BeatSection {
  name: string;
  startSec: number;
  intensity: number;
}

export interface BeatMapConfig {
  bpm: number;
  offsetSec: number;
  beatsPerBar: number;
  syncWindowSec: number;
  impactsSec: number[];
  sections: BeatSection[];
}

export interface BeatEvaluation {
  beatIndex: number;
  barIndex: number;
  isDownbeat: boolean;
  beatPhase: number; // 0..1 within current beat
  distToNearestBeatSec: number;
  onBeat: boolean;
  nearImpact: boolean;
}

/**
 * Editable Beat Map calibrated to /assets/aistudio/Cataclysm_Escape_6d77852c.mp3
 * Measured duration: 165.024s, strong opening hit at 0.65s, cadence ~132.4 BPM (0.453s/beat).
 */
export const WORLD1_BEATMAP: BeatMapConfig = {
  bpm: 132.4,
  offsetSec: 0.65,
  beatsPerBar: 4,
  syncWindowSec: 0.145,
  impactsSec: [
    0.65, 3.9, 7.8, 11.85, 15.45, 20.5, 24.5, 34.5, 38.0, 45.5, 57.0, 57.8,
    59.75, 69.0, 74.5, 80.0, 92.5, 99.5, 102.5, 116.5, 122.5, 133.6, 141.0,
    148.35, 151.0, 158.5, 161.3,
  ],
  sections: [
    { name: 'Primer Derrumbe', startSec: 0.0, intensity: 0.55 },
    { name: 'Pasajes Cristalinos', startSec: 15.45, intensity: 0.78 },
    { name: 'La Cueva del Sueño', startSec: 38.0, intensity: 0.75 },
    { name: 'Ruptura Sísmica', startSec: 57.8, intensity: 0.3 },
    { name: 'Las Raíces Incendiadas', startSec: 59.75, intensity: 0.95 },
    { name: 'El Túnel en Colapso', startSec: 102.5, intensity: 0.85 },
    { name: 'Escape al Exterior', startSec: 133.6, intensity: 1.0 },
  ],
};

export function evaluateBeatSync(
  musicTime: number,
  beatmap: BeatMapConfig = WORLD1_BEATMAP
): BeatEvaluation {
  const beatSec = 60 / beatmap.bpm;
  const rel = musicTime - beatmap.offsetSec;
  if (rel < -beatmap.syncWindowSec) {
    return {
      beatIndex: 0,
      barIndex: 0,
      isDownbeat: false,
      beatPhase: 0,
      distToNearestBeatSec: Math.abs(rel),
      onBeat: false,
      nearImpact: false,
    };
  }

  const floatBeat = rel / beatSec;
  const nearestBeat = Math.round(floatBeat);
  const distToNearestBeatSec = Math.abs(floatBeat - nearestBeat) * beatSec;
  const beatIndex = Math.max(0, Math.floor(floatBeat));
  const barIndex = Math.floor(beatIndex / beatmap.beatsPerBar);
  const beatPhase = ((floatBeat % 1) + 1) % 1;

  let nearImpact = false;
  for (let i = 0; i < beatmap.impactsSec.length; i++) {
    if (Math.abs(musicTime - beatmap.impactsSec[i]) <= beatmap.syncWindowSec) {
      nearImpact = true;
      break;
    }
  }

  return {
    beatIndex,
    barIndex,
    isDownbeat: Math.max(0, nearestBeat) % beatmap.beatsPerBar === 0,
    beatPhase,
    distToNearestBeatSec,
    onBeat: distToNearestBeatSec <= beatmap.syncWindowSec || nearImpact,
    nearImpact,
  };
}
