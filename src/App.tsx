import { Pause, Play, RotateCcw, SkipForward, Terminal, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import type { DebugSnapshot, GestureType } from './game/types';

const OPENING_CINEMATIC_URL =
  '/assets/aistudio/hailuo-03_ESCAPE_RHYTHM_RUNNER_CINEMATIC_STORYBOARD_REFERENCE_Create_a_high-quality_cinema-0_f84fda96.mp4';

const INITIAL_DEBUG: DebugSnapshot = {
  x: 245,
  y: 582,
  vx: 0,
  vy: 0,
  gravityDir: 1,
  isGrounded: true,
  groundedSurface: 'solid',
  blockedByWall: false,
  lastGesture: null,
  lastOutcome: 'Escena 1 · Calma en el hogar',
  fps: 60,
  phase: 'INTRO_HOME',
  sectionName: 'Escena · Estancia Inicial',
  musicTime: 0,
  musicDuration: 0,
  musicLoaded: false,
  audioUnlocked: false,
  progressPct: 0,
  onBeatCount: 0,
  lastActionOnBeat: false,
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
  if (snapshot.phase === 'INTRO_HOME') return 'Intro 1 · Calma en hogar';
  if (snapshot.phase === 'INTRO_UNEASE') return 'Intro 2 · Primeros temblores';
  if (snapshot.phase === 'INTRO_CATASTROPHE') return 'Intro 3 · Catástrofe';
  if (snapshot.phase === 'INTRO_DARKNESS') return 'Intro 4 · Oscuridad';
  if (snapshot.phase === 'DEAD') return 'Impacto fatal';
  if (snapshot.phase === 'VICTORY') return 'Escape completado';
  if (snapshot.blockedByWall) {
    return snapshot.isGrounded ? 'Detenido en pared' : 'En aire (pared)';
  }
  if (!snapshot.isGrounded) {
    return 'En el aire';
  }
  if (snapshot.groundedSurface === 'permeable') {
    return 'Plataforma permeable';
  }
  return snapshot.gravityDir === 1 ? 'Sobre suelo sólido' : 'Adherido al techo';
}

function formatMusicTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [debugVisible, setDebugVisible] = useState(false);
  const [debug, setDebug] = useState<DebugSnapshot>(INITIAL_DEBUG);
  const [showVideoCinematic, setShowVideoCinematic] = useState(true);
  const [videoKey, setVideoKey] = useState(0);
  const [videoAudioOn, setVideoAudioOn] = useState(false);

  const releaseVideoDecoder = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    setShowVideoCinematic(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (snapshot) => {
      setDebug(snapshot);
    });
    engineRef.current = engine;
    engine.setExternalIntroActive(true);
    engine.start();

    return () => {
      releaseVideoDecoder();
      engine.destroy();
      engineRef.current = null;
    };
  }, [releaseVideoDecoder]);

  const finishVideoCinematic = useCallback(
    (fromSkip: boolean) => {
      releaseVideoDecoder();
      engineRef.current?.completeExternalCinematic(fromSkip);
    },
    [releaseVideoDecoder]
  );

  const handleVideoError = useCallback(() => {
    releaseVideoDecoder();
    engineRef.current?.fallbackToCanvasIntro();
  }, [releaseVideoDecoder]);

  const handleVideoTap = useCallback(() => {
    engineRef.current?.unlockAudio();
    const video = videoRef.current;
    if (video && !debug.muted) {
      video.muted = false;
      setVideoAudioOn(true);
    }
  }, [debug.muted]);

  const handleResetToGameplay = useCallback(() => {
    releaseVideoDecoder();
    engineRef.current?.resetToGameplay();
  }, [releaseVideoDecoder]);

  const handleReplayIntro = useCallback(() => {
    setVideoAudioOn(debug.audioUnlocked && !debug.muted);
    setVideoKey((k) => k + 1);
    setShowVideoCinematic(true);
    engineRef.current?.replayFromIntro(true);
  }, [debug.audioUnlocked, debug.muted]);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
    const video = videoRef.current;
    if (video) {
      const nextMuted = !debug.muted;
      video.muted = nextMuted;
      setVideoAudioOn(!nextMuted);
    }
  }, [debug.muted]);

  const stopCanvasPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  const isIntroPhase =
    showVideoCinematic ||
    debug.phase === 'INTRO_HOME' ||
    debug.phase === 'INTRO_UNEASE' ||
    debug.phase === 'INTRO_CATASTROPHE' ||
    debug.phase === 'INTRO_DARKNESS';

  const waitingAudioTap =
    !showVideoCinematic &&
    debug.phase === 'INTRO_DARKNESS' &&
    (!debug.audioUnlocked || !debug.musicLoaded);

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#0b090c] touch-none select-none">
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none select-none cursor-pointer"
        aria-label="Escape: Rhythm Runner — Mundo 1: El Hogar Derrumbado"
      />

      {/* Opening MP4 Cinematic Storyboard (disposed completely upon end/skip) */}
      {showVideoCinematic && (
        <div
          onPointerDown={handleVideoTap}
          className="fixed inset-0 z-10 flex items-center justify-center bg-black cursor-pointer"
        >
          <video
            key={videoKey}
            ref={videoRef}
            src={OPENING_CINEMATIC_URL}
            autoPlay
            playsInline
            muted={!videoAudioOn || debug.muted}
            onEnded={() => finishVideoCinematic(false)}
            onError={handleVideoError}
            className="h-full w-full object-cover pointer-events-none"
          />
          <div className="pointer-events-none fixed inset-x-0 bottom-7 z-10 flex flex-col items-center gap-1 px-4 text-center">
            <p className="text-xs font-medium tracking-wide text-amber-200/90 drop-shadow">
              Mundo 1 · El Hogar Derrumbado
            </p>
            {(!debug.audioUnlocked || (!videoAudioOn && !debug.muted)) && (
              <p className="text-[11px] text-slate-200/80 drop-shadow">
                Toca la pantalla para activar el sonido
              </p>
            )}
          </div>
        </div>
      )}

      {/* Minimal narrative cue during Canvas intro / audio wait */}
      {!showVideoCinematic && isIntroPhase && (
        <div className="pointer-events-none fixed inset-x-0 bottom-7 z-10 flex flex-col items-center gap-1.5 px-4 text-center">
          <p className="text-xs font-medium tracking-wide text-amber-200/90 drop-shadow">
            {debug.phase === 'INTRO_HOME' && 'Mundo 1 · El Hogar Derrumbado'}
            {debug.phase === 'INTRO_UNEASE' && 'Un murmullo sacude las raíces antiguas...'}
            {debug.phase === 'INTRO_CATASTROPHE' && '¡La caverna cede bajo el terremoto!'}
            {debug.phase === 'INTRO_DARKNESS' &&
              (waitingAudioTap
                ? 'Toca la pantalla para iniciar la huida con música'
                : '¡Prepárate para correr!')}
          </p>
          {!debug.audioUnlocked && debug.phase !== 'INTRO_DARKNESS' && (
            <p className="text-[11px] text-slate-300/75 drop-shadow">
              Toca en cualquier lugar para activar el sonido
            </p>
          )}
        </div>
      )}

      {/* Subtle top progress hairline during active run */}
      {!showVideoCinematic && (debug.phase === 'PLAYING' || debug.phase === 'PAUSED') && (
        <div className="pointer-events-none fixed top-0 inset-x-0 z-10 h-1 bg-slate-900/60">
          <div
            className="h-full bg-amber-400/90 transition-[width] duration-100"
            style={{ width: `${debug.progressPct}%` }}
          />
        </div>
      )}

      {/* Victory banner at exterior exit */}
      {debug.phase === 'VICTORY' && (
        <div
          onPointerDown={stopCanvasPointer}
          className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-6 backdrop-blur-xs"
        >
          <div className="max-w-sm rounded-xl border border-amber-400/35 bg-slate-950/90 p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Mundo 1 Completado
            </p>
            <h1 className="mt-1.5 text-xl font-bold text-slate-100">
              Escapaste del Hogar Derrumbado
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Alcanzaste la salida al exterior tras sobrevivir al colapso subterráneo.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleResetToGameplay}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap cursor-pointer"
              >
                Jugar de nuevo
              </button>
              <button
                type="button"
                onClick={handleReplayIntro}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                Ver historia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Temporary debug telemetry overlay */}
      {debugVisible && (
        <aside
          aria-label="Panel de depuración temporal"
          className="pointer-events-none fixed top-3 left-3 z-20 w-68 rounded-lg border border-slate-700/70 bg-slate-950/80 px-3 py-2.5 text-xs text-slate-200 backdrop-blur-sm font-mono tabular-nums"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1 text-[11px] font-semibold tracking-wide text-amber-400">
            <span>DEPURACIÓN · MUNDO 1</span>
            <span className="text-slate-400">{debug.fps} FPS</span>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] leading-tight">
            <dt className="text-slate-400">Sección</dt>
            <dd className="truncate text-right text-amber-200">{debug.sectionName}</dd>

            <dt className="text-slate-400">Música</dt>
            <dd className="text-right text-cyan-300">
              {formatMusicTime(debug.musicTime)} / {formatMusicTime(debug.musicDuration)}
            </dd>

            <dt className="text-slate-400">Ritmo</dt>
            <dd className="text-right text-emerald-300">
              {debug.onBeatCount} aciertos · {debug.lastActionOnBeat ? 'A tiempo' : 'Libre'}
            </dd>

            <dt className="text-slate-400">Posición</dt>
            <dd className="text-right text-slate-100">
              x: {debug.x} · y: {debug.y} ({debug.progressPct}%)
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

      {/* Minimal utility bar */}
      <div
        onPointerDown={stopCanvasPointer}
        className="fixed top-3 right-3 z-20 flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/75 p-1 backdrop-blur-sm"
      >
        {isIntroPhase && (
          <button
            type="button"
            onClick={() =>
              showVideoCinematic
                ? finishVideoCinematic(true)
                : engineRef.current?.skipIntroAndPlay()
            }
            title="Saltar presentación"
            className="flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-amber-300 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Saltar</span>
          </button>
        )}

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

        {!isIntroPhase && (
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            title={debug.paused ? 'Reanudar' : 'Pausar'}
            aria-label={debug.paused ? 'Reanudar' : 'Pausar'}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            {debug.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={handleResetToGameplay}
          title="Reiniciar carrera"
          aria-label="Reiniciar carrera"
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleToggleMute}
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
