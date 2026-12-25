import { clsx } from 'clsx';
import { motion } from 'motion/react';
import type { Day } from '@/domain/day';
import { weekdayName } from '@/domain/format';
import { TONE, type Tone } from './tone';

export interface DayBar {
  day: Day;
  value: number | null;
}

interface Props {
  bars: DayBar[];
  /** The bar that is being answered now. It is the bright one. */
  current: Day;
  goal: number;
  goalLabel: string;
  tone: Tone;
  /** Read aloud in place of the picture. */
  summary: string;
  className?: string;
}

const spring = { type: 'spring', stiffness: 380, damping: 34 } as const;

/** The last days as bars, with the goal as a dashed line. Everything moves with transforms only. */
export function DayBars({ bars, current, goal, goalLabel, tone, summary, className }: Props) {
  const top = Math.max(goal * 1.3, ...bars.map((b) => b.value ?? 0)) || 1;
  const down = (value: number) => `${(1 - Math.min(1, value / top)) * 100}%`;
  return (
    <figure className={clsx('flex flex-col', className)}>
      <figcaption className="sr-only">{summary}</figcaption>
      <div aria-hidden className="relative flex min-h-0 flex-1">
        <div className="relative flex flex-1 items-stretch justify-between">
          {bars.map((b) => (
            <div key={b.day} className="relative w-5.5 overflow-hidden">
              {b.value === null ? (
                <span className="absolute inset-x-0 bottom-0 h-0.75 rounded-full bg-line" />
              ) : (
                <motion.span
                  className={clsx('absolute inset-0 rounded-t-bar', b.day === current ? TONE[tone].fill : TONE[tone].dim)}
                  initial={{ y: '100%' }}
                  animate={{ y: down(b.value) }}
                  transition={spring}
                />
              )}
            </div>
          ))}
        </div>
        <span className="w-14 shrink-0" />
        <motion.div className="pointer-events-none absolute inset-0" initial={false} animate={{ y: down(goal) }} transition={spring}>
          <span className="absolute top-0 right-14 left-0 border-t-[1.5px] border-dashed border-soft" />
          <span className="absolute top-0 right-0 -translate-y-1/2 font-mono text-sm tracking-tight text-soft">{goalLabel}</span>
        </motion.div>
      </div>
      <div aria-hidden className="mr-14 flex justify-between border-t border-line pt-1.5">
        {bars.map((b) => (
          <span key={b.day} className={clsx('w-5.5 text-center text-sm', b.day === current ? 'font-semibold text-text' : 'text-quiet')}>
            {weekdayName(b.day)[0]}
          </span>
        ))}
      </div>
    </figure>
  );
}
