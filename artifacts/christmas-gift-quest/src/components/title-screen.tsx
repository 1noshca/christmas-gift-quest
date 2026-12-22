import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

type Props = { boyArt: string; onStart: () => void };

// Timeline (ms) — mirrors the Black 2 / White 2 intro:
// 1 dark snowy screen -> 2 logo -> 3 CHRISTMAS VERSION -> 4 sparkles -> 5 trainer -> 6 hold
const STAGES = [0, 1700, 3700, 4700, 6200, 8200];

const SPARKLES = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 13.3) * 10000; return x - Math.floor(x); };
  return { left: 8 + r(1) * 84, top: 12 + r(2) * 52, size: 6 + r(3) * 14, delay: r(4) * 2.4, dur: 1.4 + r(5) * 1.6, warm: r(6) > 0.55 };
});

function SnowCanvas({ intensity }: { intensity: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const level = useRef(intensity);
  level.current = intensity;
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const flakes = Array.from({ length: 220 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.6, v: 0.04 + Math.random() * 0.12,
      s: Math.random() * Math.PI * 2, drift: 0.2 + Math.random() * 0.6, rank: i / 220,
    }));
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener('resize', resize);
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      ctx.clearRect(0, 0, w, h);
      const shown = 70 + level.current * 150;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.v * dt * (0.8 + level.current * 0.9); f.s += dt * f.drift;
        if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); }
        if (i > shown) continue;
        const x = (f.x + Math.sin(f.s) * 0.015) * w, y = f.y * h;
        ctx.globalAlpha = 0.35 + f.r / 4;
        ctx.fillStyle = f.r > 2.6 ? '#dff1ff' : '#ffffff';
        ctx.beginPath(); ctx.arc(x, y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="ts-snow" aria-hidden="true" />;
}

export function TitleScreen({ boyArt, onStart }: Props) {
  const [stage, setStage] = useState(0);
  const stageRef = useRef(0);
  stageRef.current = stage;

  useEffect(() => {
    const timers = STAGES.slice(1).map((ms, i) => window.setTimeout(() => setStage((current) => Math.max(current, i + 1)), ms));
    return () => timers.forEach(window.clearTimeout);
  }, []);

  const advance = useCallback(() => {
    if (stageRef.current >= STAGES.length - 1) onStart();
    else setStage(STAGES.length - 1);
  }, [onStart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); advance(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  const ready = stage >= 5;
  return (
    <div
      className={`title-screen stage-${stage}`}
      style={{ '--boy-art': `url("${boyArt}")` } as CSSProperties}
      role="dialog" aria-modal="true" aria-labelledby="welcome-title" onPointerDown={advance}
    >
      <div className="ts-sky" aria-hidden="true" />
      <div className="ts-aurora" aria-hidden="true" />
      <SnowCanvas intensity={stage >= 3 ? 1 : stage >= 1 ? 0.5 : 0.25} />

      <div className="ts-logo-wrap">
        <h1 id="welcome-title" className="sr-only">Pokémon Christmas Version</h1>
        <div className="ts-pokemon" aria-hidden="true">
          <span className="ts-pokemon-back">Pokémon</span>
          <span className="ts-pokemon-front">Pokémon</span>
          <i className="ts-shine" />
        </div>
        <div className="ts-version" aria-hidden="true">
          <div className="ts-version-clip">
            <span className="ts-christmas">CHRISTMAS</span>
            <i className="ts-swoosh" />
          </div>
          <span className="ts-versiontext">VERSION</span>
        </div>
      </div>

      <div className="ts-sparkles" aria-hidden="true">
        {SPARKLES.map((s, i) => (
          <b key={i} className={s.warm ? 'warm' : ''} style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }} />
        ))}
      </div>
      <div className="ts-flash" aria-hidden="true" />

      <div className="ts-ground" aria-hidden="true">
        <span className="ts-trainer-shadow" />
        <span className="ts-trainer" />
      </div>

      <div className={`ts-prompt ${ready ? 'show' : ''}`}>
        <span className="ts-start">PRESS START</span>
        <small>ENTER · TAP · CLICK</small>
      </div>
      {!ready && <div className="ts-skip" aria-hidden="true">TAP TO SKIP</div>}
    </div>
  );
}
