import { motion } from 'motion/react';

const BARS = [
  { x: 27, top: 51, fill: 'var(--color-sleep)' },
  { x: 42, top: 30, fill: 'var(--color-steps)' },
  { x: 57, top: 43, fill: 'var(--color-exercise)' },
  { x: 72, top: 35, fill: 'var(--color-food)' },
];

/** The SBM mark: four bars, one for each pillar. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="24 27 61 54" className={className} role="img" aria-label="SBM">
      {BARS.map((b, i) => (
        <motion.rect
          key={b.x}
          x={b.x}
          y={b.top}
          width={10}
          height={78 - b.top}
          rx={4}
          fill={b.fill}
          style={{ originY: 1 }}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.05 * i }}
        />
      ))}
    </svg>
  );
}
