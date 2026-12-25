import { clsx } from 'clsx';
import { motion, useReducedMotion, type MotionValue } from 'motion/react';
import { TONE, type Tone } from './tone';

const BARS: { tone: Tone; height: string }[] = [
  { tone: 'sleep', height: '56%' },
  { tone: 'steps', height: '100%' },
  { tone: 'exercise', height: '73%' },
  { tone: 'food', height: '90%' },
];

/** The four bars of the mark. They breathe while something loads, or stretch with `grow`. */
export function FourBars({ busy = true, grow, className }: { busy?: boolean; grow?: MotionValue<number>; className?: string }) {
  const still = useReducedMotion();
  return (
    <span aria-hidden className={clsx('flex items-end gap-1.5', className)}>
      {BARS.map((b, i) => (
        <motion.span
          key={`${b.tone}${busy}`}
          className={clsx('w-2.5 origin-bottom rounded-bar', TONE[b.tone].fill)}
          style={busy || still ? { height: b.height } : { height: b.height, scaleY: grow }}
          animate={busy && !still ? { scaleY: [0.35, 1, 0.35] } : undefined}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }}
        />
      ))}
    </span>
  );
}
