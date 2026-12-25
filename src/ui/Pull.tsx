import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { thud } from '@/native/haptics';
import { FourBars } from './FourBars';
import { MOVE } from './springs';

/** Pulled this far, letting go refreshes. */
const READY = 62;
/** Long enough to see that something happened. */
const SHOWN = 900;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Pull the page down to refresh it. The four bars stretch with the finger. */
export function Pull({ onPull, children }: { onPull: () => Promise<unknown>; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const grow = useTransform(y, [0, READY], [0.12, 1]);
  const seen = useTransform(y, [10, 44], [0, 1]);
  const [busy, setBusy] = useState(false);
  const refresh = useRef(onPull);
  useEffect(() => {
    refresh.current = onPull;
  });

  useEffect(() => {
    const el = box.current!;
    let from: { x: number; y: number } | null = null;
    let pulling = false;
    let working = false;

    const start = (e: TouchEvent) => {
      const t = e.touches[0]!;
      from = !working && window.scrollY <= 0 && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      pulling = false;
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const t = e.touches[0]!;
      const [dx, dy] = [t.clientX - from.x, t.clientY - from.y];
      if (!pulling) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        // Sideways belongs to the week, upwards to the page.
        if (dy <= Math.abs(dx) || window.scrollY > 0) {
          from = null;
          return;
        }
        pulling = true;
      }
      if (e.cancelable) e.preventDefault();
      const to = Math.min(120, Math.max(0, dy) * 0.45);
      if (y.get() < READY && to >= READY) thud();
      y.set(to);
    };
    const end = async () => {
      if (!pulling) return;
      from = null;
      pulling = false;
      if (y.get() < READY) {
        animate(y, 0, MOVE);
        return;
      }
      working = true;
      setBusy(true);
      animate(y, READY + 12, MOVE);
      await Promise.all([refresh.current(), wait(SHOWN)]);
      working = false;
      setBusy(false);
      animate(y, 0, MOVE);
    };
    el.addEventListener('touchstart', start, { passive: true });
    // Not passive, because the page must not scroll while it is being pulled.
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [y]);

  return (
    <div ref={box} className="relative min-h-dvh">
      <motion.div style={{ opacity: seen }} className="pointer-events-none absolute inset-x-0 top-[calc(var(--edge-top)+8px)] flex h-11 justify-center">
        <FourBars busy={busy} grow={grow} className="h-full" />
      </motion.div>
      <output className="sr-only">{busy && 'Refreshing'}</output>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
}
