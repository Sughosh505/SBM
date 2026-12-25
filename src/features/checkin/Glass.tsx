import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect } from 'react';

const SHAPE = 'M12 8h96l-11 136a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9Z';
const EMPTY = 156;
const FULL = 26;
/** One wave is 60 wide, so a slide of 60 looks endless. */
const WAVES = `M-120 0${'q15 -7 30 0t30 0'.repeat(6)}V12H-120Z`;

/** A glass that is full at the goal. New water sloshes, then comes to rest. */
export function Glass({ share, className }: { share: number; className?: string }) {
  const still = useReducedMotion();
  const level = useMotionValue(0);
  const tilt = useMotionValue(0);
  const waves = useMotionValue(0);
  const slide = useMotionValue(0);
  const to = Math.min(1, share);

  useEffect(() => {
    if (still) {
      level.set(to);
      return;
    }
    const push = to - level.get();
    if (!push) return;
    const runs = [
      animate(level, to, { type: 'spring', stiffness: 90, damping: 13 }),
      animate(tilt, 0, { type: 'spring', stiffness: 60, damping: 3.4, velocity: tilt.getVelocity() + push * 190 }),
      animate(waves, [Math.max(waves.get(), 0.6), 0], { duration: 2.6, ease: 'easeOut' }),
      animate(slide, [0, 60], { duration: 1.3, ease: 'linear', repeat: 1 }),
    ];
    return () => runs.forEach((r) => r.stop());
  }, [to, still, level, tilt, waves, slide]);

  const y = useTransform(level, (v) => EMPTY - v * (EMPTY - FULL));
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden>
      <clipPath id="inside">
        <path d={SHAPE} />
      </clipPath>
      <g clipPath="url(#inside)" className="text-soft">
        <motion.g style={{ y, rotate: tilt, transformBox: 'view-box', originX: '60px', originY: '0px' }}>
          <motion.g style={{ scaleY: waves, transformBox: 'view-box', originX: '60px', originY: '8px' }}>
            <motion.path d={WAVES} style={{ x: slide }} fill="currentColor" opacity="0.55" />
          </motion.g>
          <rect x="-60" y="0" width="240" height="220" fill="currentColor" opacity="0.55" />
        </motion.g>
      </g>
      <path d={SHAPE} fill="none" className="stroke-edge" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
