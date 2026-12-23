import { useEffect, useMemo, useRef, useState } from 'react';

// ---- Edit the words here ----
const NAME = 'Shalwin';
const LINE_ONE = 'MERRY CHRISTMAS';
const LINE_TWO = 'I hope you liked this game';

type Props = { onPlayAgain: () => void };

type Rocket = { x: number; y: number; ty: number; vy: number; hue: string };
type Spark = {
  x: number; y: number; vx: number; vy: number; life: number; max: number;
  color: string; w: number; streak: number; dot: boolean; twinkle: number; drag: number; grav: number;
};

const PALETTES = [
  { outer: '#c6ff7a', inner: '#35d6ff' }, // green / blue ring (like the video)
  { outer: '#ff9ac1', inner: '#a874ff' }, // pink / purple
  { outer: '#ffe27a', inner: '#ff5b4d' }, // gold / red
  { outer: '#ffffff', inner: '#7fd0ff' }, // icy white
  { outer: '#7dffb0', inner: '#ff4d5e' }, // christmas green / red
];

function FireworksCanvas({ finale }: { finale: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const finaleRef = useRef(finale);
  const finaleFired = useRef(false);
  finaleRef.current = finale;

  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const queue: number[] = []; // delayed launches (seconds from start)
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener('resize', resize);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const R = (a: number, b: number) => a + Math.random() * (b - a);
    const scale = () => Math.max(0.6, Math.min(1.5, Math.min(w, h * 0.75) / 620));

    const launch = (x?: number, ty?: number) => {
      if (rockets.length > 8 || sparks.length > 1400) return;
      const p = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      rockets.push({ x: x ?? R(w * 0.12, w * 0.88), y: h + 8, ty: ty ?? R(h * 0.14, h * 0.46), vy: 0, hue: p.outer });
      (rockets[rockets.length - 1] as Rocket & { p?: typeof p }).p = p;
    };

    const burst = (x: number, y: number, p: { outer: string; inner: string }) => {
      const s = scale();
      const kind = Math.random();
      if (kind < 0.5) {
        // double / triple ring "petal" burst
        const rings = Math.random() < 0.5 ? 2 : 3;
        for (let r = 0; r < rings; r++) {
          const n = 46 + r * 14, speed = (150 + r * 105) * s * (r === rings - 1 ? 1 : 0.92);
          const color = r === rings - 1 ? p.outer : r === 0 ? p.inner : '#ffffff';
          const off = Math.random() * Math.PI;
          for (let i = 0; i < n; i++) {
            const a = off + (i / n) * Math.PI * 2;
            sparks.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0, max: R(1.7, 2.1), color, w: 2.2, streak: 0.05, dot: false, twinkle: 0, drag: 2.1, grav: 38 });
          }
        }
      } else if (kind < 0.8) {
        // sparkling sphere of dots
        for (let i = 0; i < 74; i++) {
          const a = Math.random() * Math.PI * 2, sp = Math.sqrt(Math.random()) * 230 * s;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: R(2.0, 2.9), color: Math.random() < 0.5 ? '#ffffff' : p.inner, w: R(1.6, 3), streak: 0.004, dot: true, twinkle: R(6, 14), drag: 2.6, grav: 55 });
        }
      } else {
        // spiky starburst
        const n = 34, off = Math.random();
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * Math.PI * 2, sp = (i % 2 ? 300 : 210) * s;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: R(1.2, 1.6), color: i % 2 ? p.outer : p.inner, w: 2.6, streak: 0.09, dot: false, twinkle: 0, drag: 3.2, grav: 20 });
        }
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2, sp = R(20, 110) * s;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: R(1.4, 2), color: '#fff6c8', w: 2, streak: 0.004, dot: true, twinkle: 10, drag: 2, grav: 40 });
        }
      }
      // soft flash
      const g = ctx.createRadialGradient(x, y, 0, x, y, 90 * s);
      g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - 100 * s, y - 100 * s, 200 * s, 200 * s);
    };

    const start = performance.now();
    let last = start, nextLaunch = 0.5;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const t = (now - start) / 1000;

      // fade previous frame (keeps trails)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 13)})`; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      // scheduling: slow start -> busy -> finale -> gentle
      if (finaleRef.current && !finaleFired.current) {
        finaleFired.current = true;
        for (let i = 0; i < 9; i++) queue.push(t + i * 0.13);
      }
      for (let i = queue.length - 1; i >= 0; i--) if (t >= queue[i]) {
        queue.splice(i, 1);
        const k = 9 - queue.length - 1;
        launch(w * (0.1 + 0.8 * ((k * 0.37) % 1)), h * R(0.12, 0.4));
      }
      if (t >= nextLaunch) {
        const base = finaleFired.current ? 1.1 : Math.max(0.35, 1.1 - t * 0.12);
        launch(); if (!finaleFired.current && t > 3 && Math.random() < 0.5) launch();
        nextLaunch = t + base * R(0.7, 1.3) * (reduced ? 2 : 1);
      }

      // rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i] as Rocket & { p: { outer: string; inner: string } };
        r.y -= (r.y - r.ty) * Math.min(1, dt * 2.6) + 90 * dt;
        ctx.fillStyle = '#fff2c4'; ctx.beginPath(); ctx.arc(r.x + Math.sin(r.y * 0.05) * 1.2, r.y, 2.2, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,200,120,.5)'; ctx.fillRect(r.x - 1, r.y, 2, 16);
        if (r.y - r.ty < 6) { burst(r.x, r.y, r.p); rockets.splice(i, 1); }
      }
      // sparks
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt; if (p.life >= p.max) { sparks.splice(i, 1); continue; }
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d + p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = 1 - p.life / p.max;
        let alpha = Math.min(1, k * 1.6);
        if (p.twinkle) alpha *= 0.55 + 0.45 * Math.sin(p.life * p.twinkle + p.x);
        ctx.globalAlpha = Math.max(0, alpha); ctx.strokeStyle = p.color; ctx.fillStyle = p.color;
        if (p.dot) { ctx.beginPath(); ctx.arc(p.x, p.y, p.w * (0.6 + 0.4 * k), 0, 6.3); ctx.fill(); }
        else { ctx.lineWidth = p.w * (0.5 + 0.5 * k); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * p.streak, p.y - p.vy * p.streak); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="fw-canvas" aria-hidden="true" />;
}

export function FireworksEnding({ onPlayAgain }: Props) {
  const [stage, setStage] = useState(0); // 0 show, 1 finale, 2 message, 3 button
  useEffect(() => {
    const ts = [window.setTimeout(() => setStage((s) => Math.max(s, 1)), 7000),
      window.setTimeout(() => setStage((s) => Math.max(s, 2)), 8600),
      window.setTimeout(() => setStage((s) => Math.max(s, 3)), 12000)];
    return () => ts.forEach(window.clearTimeout);
  }, []);
  const stars = useMemo(() => Array.from({ length: 70 }, (_, i) => {
    const r = (n: number) => { const x = Math.sin(i * 57.3 + n * 9.1) * 10000; return x - Math.floor(x); };
    return `${(r(1) * 100).toFixed(2)}vw ${(r(2) * 70).toFixed(2)}vh 0 ${r(3) > 0.8 ? 1 : 0}px rgba(255,255,255,${(0.35 + r(4) * 0.6).toFixed(2)})`;
  }).join(','), []);

  return (
    <div className={`fw-ending fw-stage-${stage}`} role="dialog" aria-modal="true" aria-labelledby="ending-title"
      onPointerDown={() => { if (stage < 2) setStage(2); }}>
      <div className="fw-sky" aria-hidden="true" />
      <i className="fw-stars" style={{ boxShadow: stars }} aria-hidden="true" />
      <FireworksCanvas finale={stage >= 1} />
      <svg className="fw-village" viewBox="0 0 800 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 140V92C80 70 150 84 230 74S380 54 470 72 650 88 800 66V140Z" fill="#0a1230" />
        <path d="M0 140V112C120 96 210 112 330 100S560 92 680 106 770 100 800 98V140Z" fill="#050a1c" />
        {[60, 130, 610, 700, 760].map((x, i) => (
          <path key={x} d={`M${x} ${112 - (i % 2) * 6}l-16 34h32zM${x} ${96 - (i % 2) * 6}l-13 30h26zM${x} ${82 - (i % 2) * 6}l-10 26h20z`} fill="#03060f" />
        ))}
      </svg>
      <div className="fw-message">
        <h1 id="ending-title" className="fw-title">{LINE_ONE}</h1>
        <div className="fw-name">{NAME}</div>
        <p className="fw-sub">{LINE_TWO}</p>
        <button className="fw-btn" onClick={onPlayAgain}>PLAY AGAIN <span aria-hidden="true">↻</span></button>
      </div>
    </div>
  );
}
