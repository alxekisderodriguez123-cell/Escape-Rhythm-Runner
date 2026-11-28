import { Pause, Play, RotateCcw, Terminal, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import type { DebugSnapshot, GestureType } from './game/types';

const INITIAL_DEBUG: DebugSnapshot = {
  x: 110,
  y: 582,
  vx: 295,
  vy: 0,
  gravityDir: 1,
  isGrounded: false,
  groundedSurface: null,
  blockedByWall: false,
  lastGesture: null,
  lastOutcome: 'Listo · Avance automático',
  fps: 60,
  lap: 1,
  paused: false,
  muted: false,
};

function formatGestureLabel(gesture: GestureType | null): string {
  if (gesture === 'TAP') return 'Toque simple';
  if (gesture === 'SWIPE_UP') return 'Deslizar arriba';
  if (gesture === 'SWIPE_DOWN') return 'Deslizar abajo';
  return 'Ninguno';
}

function formatStateLabel(snapshot: DebugSnapshot): string {
  if (snapshot.blockedByWall) {
    return snapshot.isGrounded ? 'Detenido en pared' : 'En aire (pared)';
  }
  if (!snapshot.isGrounded) {
    return 'En el aire';
  }
  if (snapshot.groundedSurface === 'permeable') {
    return 'Sobre plataforma permeable';
  }
  return snapshot.gravityDir === 1 ? 'Sobre suelo sólido' : 'Adherido al techo';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [debugVisible, setDebugVisible] = useState(true);
  const [debug, setDebug] = useState<DebugSnapshot>(INITIAL_DEBUG);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (snapshot) => {
      setDebug(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const stopCanvasPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#0b0e16] touch-none select-none">
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none select-none cursor-pointer"
        aria-label="Lienzo de juego prototipo etapa 1"
      />

      {/* Temporary debug telemetry overlay (pointer-events-none so gestures pass straight through to canvas) */}
      {debugVisible && (
        <aside
          aria-label="Panel de depuración temporal"
          className="pointer-events-none fixed top-3 left-3 z-10 w-64 rounded-lg border border-slate-700/70 bg-slate-950/75 px-3 py-2.5 text-xs text-slate-200 backdrop-blur-sm font-mono tabular-nums"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1 text-[11px] font-semibold tracking-wide text-amber-400">
            <span>DEPURACIÓN TEMPORAL</span>
            <span className="text-slate-400">{debug.fps} FPS</span>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] leading-tight">
            <dt className="text-slate-400">Posición</dt>
            <dd className="text-right text-slate-100">
              x: {debug.x} · y: {debug.y}
            </dd>

            <dt className="text-slate-400">Velocidad</dt>
            <dd className="text-right text-slate-100">
              vx: {debug.vx} · vy: {debug.vy}
            </dd>

            <dt className="text-slate-400">Gravedad</dt>
            <dd className="text-right font-semibold text-amber-300">
              {debug.gravityDir === 1 ? 'Normal (+1)' : 'Invertida (-1)'}
            </dd>

            <dt className="text-slate-400">Estado</dt>
            <dd className="text-right text-cyan-300">{formatStateLabel(debug)}</dd>

            <dt className="text-slate-400">Gesto</dt>
            <dd className="text-right text-slate-100">{formatGestureLabel(debug.lastGesture)}</dd>

            <dt className="text-slate-400">Evento</dt>
            <dd className="truncate text-right text-slate-300" title={debug.lastOutcome}>
              {debug.lastOutcome}
            </dd>
          </dl>
        </aside>
      )}

      {/* Minimal utility controls (debug toggle, pause, reset, audio) */}
      <div
        onPointerDown={stopCanvasPointer}
        className="fixed top-3 right-3 z-20 flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-950/75 p-1 backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={() => setDebugVisible((v) => !v)}
          title={debugVisible ? 'Ocultar depuración' : 'Mostrar depuración'}
          className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            debugVisible
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Terminal className="h-3.5 w-3.5" />
          <span>Debug</span>
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.togglePause()}
          title={debug.paused ? 'Reanudar' : 'Pausar'}
          aria-label={debug.paused ? 'Reanudar' : 'Pausar'}
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          {debug.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.reset()}
          title="Reiniciar"
          aria-label="Reiniciar"
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.toggleMute()}
          title={debug.muted ? 'Activar audio' : 'Silenciar audio'}
          aria-label={debug.muted ? 'Activar audio' : 'Silenciar audio'}
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          {debug.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </main>
  );
}
