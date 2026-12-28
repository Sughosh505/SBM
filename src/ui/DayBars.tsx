import { StarIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Day } from '@/domain/day';
import { weekdayName } from '@/domain/format';
import { thud } from '@/native/haptics';
import { fresh, slideY } from './slide';
import { MOVE, OUT, POP } from './springs';
import { Tick } from './Tick';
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
  /** What pops up on the goal line once this answer reaches it: a star when it earns one, else a tick. */
  reached?: 'star' | 'tick' | null;
  /** Read aloud in place of the picture. */
  summary: string;
  /** Drawn behind the bars, standing on the same ground. */
  behind?: ReactNode;
  className?: string;
}

/** The last days as bars, with the goal as a dashed line. Everything moves with transforms only. */
export function DayBars({ bars, current, goal, goalLabel, tone, reached = null, summary, behind, className }: Props) {
  const top = Math.max(goal * 1.3, ...bars.map((b) => b.value ?? 0)) || 1;
  const down = (value: number) => `${(1 - Math.min(1, value / top)) * 100}%`;
  // When it opens, the bar grows first and the goal answers after it.
  const [delay, setDelay] = useState(0.3);
  useEffect(() => {
    const timer = setTimeout(() => setDelay(0), 350);
    return () => clearTimeout(timer);
  }, []);
  const before = useRef(reached);
  useEffect(() => {
    if (reached && !before.current) thud();
    before.current = reached;
  }, [reached]);

  return (
    <figure className={clsx('flex flex-col', className)}>
      <figcaption className="sr-only">{summary}</figcaption>
      <div aria-hidden className="relative flex min-h-0 flex-1">
        {behind}
        <div className="relative flex flex-1 items-stretch justify-between">
          {bars.map((b) => (
            <div key={b.day} className="relative w-5.5 overflow-hidden">
              {b.value === null ? (
                <span className="absolute inset-x-0 bottom-0 h-0.75 rounded-full bg-line" />
              ) : b.day !== current ? (
                <span className={clsx('slide spring-move absolute inset-0 rounded-t-bar', TONE[tone].dim)} {...fresh(true)} style={slideY(down(b.value), '100%')} />
              ) : (
                // This one follows a finger, so its spring has to keep the speed it had.
                <motion.span
                  className={clsx('absolute inset-0 rounded-t-bar', TONE[tone].fill)}
                  initial={{ y: '100%' }}
                  animate={{ y: down(b.value) }}
                  transition={MOVE}
                />
              )}
            </div>
          ))}
        </div>
        <span className="w-[4rem] shrink-0" />
        <motion.div className="pointer-events-none absolute inset-0" initial={false} animate={{ y: down(goal) }} transition={MOVE}>
          <span className="absolute top-0 right-[4rem] left-0 border-t-[1.5px] border-dashed border-soft" />
          <motion.span
            className={clsx('absolute -top-px right-[4rem] left-0 h-0.75 origin-left rounded-full', TONE[tone].fill)}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: reached ? 1 : 0 }}
            transition={{ duration: 0.4, ease: OUT, delay }}
          />
          <span className="absolute top-0 right-0 flex h-0 items-center">
            <AnimatePresence mode="popLayout" initial={false}>
              {reached ? (
                <motion.span
                  key={reached}
                  className={clsx('relative text-3xl', TONE[tone].icon)}
                  initial={{ scale: 0, rotate: -50 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, transition: { duration: 0.1 } }}
                  transition={{ ...POP, delay }}
                >
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-current"
                    initial={{ scale: 0.4, opacity: 0.9 }}
                    animate={{ scale: 2, opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut', delay }}
                  />
                  {reached === 'star' ? <StarIcon weight="fill" /> : <Tick delay={delay} />}
                </motion.span>
              ) : (
                <motion.span
                  key="goal"
                  className="font-mono text-sm tracking-tight text-soft"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  {goalLabel}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </motion.div>
      </div>
      <div aria-hidden className="mr-[4rem] flex justify-between border-t border-line pt-1.5">
        {bars.map((b) => (
          <span key={b.day} className={clsx('w-5.5 text-center text-sm', b.day === current ? 'font-semibold text-text' : 'text-quiet')}>
            {weekdayName(b.day)[0]}
          </span>
        ))}
      </div>
    </figure>
  );
}
