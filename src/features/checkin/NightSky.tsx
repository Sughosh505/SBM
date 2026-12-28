import { MoonIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { memo, useEffect } from 'react';
import { FILL } from '@/ui/springs';

const part = (n: number) => n - Math.floor(n);
/** Where the stars are, in percent, spread without rows or gaps, and how much sleep brings each one out. */
const STARS = Array.from({ length: 22 }, (_, i) => ({
  left: 2 + part(0.31 + i * 0.7548777) * 94,
  top: 3 + part(0.12 + i * 0.5698403) * 46,
  size: i % 3 ? 2 : 3,
  after: 0.1 + part(i * 0.618034) * 0.85,
})).toSorted((a, b) => a.after - b.after);

/** Drawn again only when one more comes out, and not for every step of the ruler. */
const Stars = memo(({ out }: { out: number }) =>
  STARS.map((s, i) => (
    <span
      key={s.after}
      className={clsx('spring-pop absolute rounded-full bg-text opacity-75', i >= out && '[transform:scale(0)]')}
      style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
    />
  )),
);

/** The night behind the bars. The moon climbs with every hour slept and is highest at the goal. */
export function NightSky({ share }: { share: number }) {
  const still = useReducedMotion();
  const at = useMotionValue(0);
  useEffect(() => {
    if (still) {
      at.set(share);
      return;
    }
    const run = animate(at, share, FILL);
    return () => run.stop();
  }, [share, still, at]);
  const x = useTransform(at, (v) => `${Math.min(1.5, Math.max(0, v)) * 54}%`);
  const y = useTransform(at, (v) => `${(1 - Math.sin(Math.min(1, Math.max(0, v)) * (Math.PI / 2))) * 108}%`);
  return (
    <div className="pointer-events-none absolute inset-x-0 -top-20 bottom-0 overflow-hidden">
      <Stars out={STARS.filter((s) => share > s.after).length} />
      <motion.span style={{ x, y }} className="absolute inset-0 text-5xl text-sleep">
        <MoonIcon weight="fill" />
      </motion.span>
    </div>
  );
}
