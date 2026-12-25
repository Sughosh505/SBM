import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

const COLOURS = ['--color-sleep', '--color-steps', '--color-exercise', '--color-food'];

/** Two short seconds of paper in the four pillar colours. Nothing at all with reduced motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const el = ref.current!;
    const ctx = el.getContext('2d')!;
    const scale = window.devicePixelRatio || 1;
    const [w, h] = [el.clientWidth, el.clientHeight];
    el.width = w * scale;
    el.height = h * scale;
    ctx.scale(scale, scale);
    const style = getComputedStyle(el);
    const bits = Array.from({ length: 90 }, (_, i) => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.4,
      y: h * 0.42,
      vx: (Math.random() - 0.5) * 460,
      vy: -320 - Math.random() * 420,
      spin: (Math.random() - 0.5) * 14,
      turn: Math.random() * 6,
      size: 5 + Math.random() * 5,
      colour: style.getPropertyValue(COLOURS[i % 4]!),
    }));
    let frame = 0;
    let before = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.04, before ? (now - before) / 1000 : 0);
      before = now;
      const age = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.vy += 900 * dt;
        b.vx *= 1 - 0.9 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.turn += b.spin * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, 2.4 - age));
        ctx.translate(b.x, b.y);
        ctx.rotate(b.turn);
        ctx.fillStyle = b.colour;
        ctx.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * 0.66 * Math.abs(Math.cos(b.turn)) + 1);
        ctx.restore();
      }
      if (age < 2.4) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, w, h);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [still]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
