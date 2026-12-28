import { StarIcon } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { StarKey } from '@/domain/score';
import { tap } from '@/native/haptics';
import { Roll } from '@/ui/Roll';
import { POP } from '@/ui/springs';
import { TONE } from '@/ui/tone';
import { useWaking } from './waking';

/** A star that was just earned, and where it was on the screen before this one. */
export interface Landing {
  key: StarKey;
  x: number;
  y: number;
}

const FLIGHT = 0.75;
/** Seconds until this star is in the counter. Its dot in the week lights up at the same moment. */
export const landsAt = (i: number): number => 0.1 + i * 0.13 + FLIGHT;

/** All stars so far. New ones fly in from where the finish left them. */
export function StarCounter({ total, landing }: { total: number; landing: Landing[] }) {
  const still = useReducedMotion();
  const waking = useWaking();
  const flying = still ? [] : landing;
  const icon = useRef<HTMLSpanElement>(null);
  const [goal, setGoal] = useState<{ x: number; y: number }>();
  const [landed, setLanded] = useState(0);
  const shown = total - flying.length + landed;

  useLayoutEffect(() => {
    if (!flying.length) return;
    const r = icon.current!.getBoundingClientRect();
    setGoal({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }, [flying.length]);

  return (
    <>
      <Link
        to="/stats?view=progress"
        aria-label={`${total} ${total === 1 ? 'star' : 'stars'} so far`}
        className="press flex min-h-12 shrink-0 items-center"
      >
        <motion.span
          key={landed}
          initial={landed ? { scale: 1.28 } : false}
          animate={{ scale: 1 }}
          transition={POP}
          className="flex items-center gap-1.5 rounded-full glass px-3.5 py-2"
        >
          <span ref={icon} className="text-lg text-food">
            <StarIcon weight="fill" aria-hidden />
          </span>
          <Roll text={String(shown)} still={!waking} className="text-lg font-semibold" />
        </motion.span>
      </Link>
      {goal &&
        flying.map((s, i) => {
          const move = { duration: FLIGHT, delay: landsAt(i) - FLIGHT };
          return (
            <motion.span
              key={s.key}
              aria-hidden
              className="pointer-events-none fixed top-0 left-0 z-20 -mt-4 -ml-4 text-3xl leading-none"
              initial={{ x: s.x, y: s.y, scale: 1, opacity: 1 }}
              animate={{ x: goal.x, y: goal.y, scale: 0.5, opacity: 0 }}
              transition={{
                ...move,
                x: { ...move, ease: 'easeIn' },
                y: { ...move, ease: 'easeOut' },
                opacity: { duration: 0.08, delay: move.delay + move.duration - 0.04 },
              }}
              onAnimationComplete={() => {
                tap();
                setLanded((n) => n + 1);
              }}
            >
              <StarIcon weight="fill" className={TONE[s.key].icon} />
            </motion.span>
          );
        })}
    </>
  );
}
