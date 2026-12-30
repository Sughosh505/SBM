import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { formatMinutes, formatNumber, TYPE_LABEL } from '@/domain/format';
import { moved, summariseWeek } from '@/domain/history';
import { lastSeven, todaySoFar } from '@/domain/home';
import { FOOD_KEYS, type FoodKey, type Level } from '@/domain/score';
import { pointFor } from '@/domain/stats';
import type { CheckIn } from '@/domain/types';
import { verdict } from '@/domain/verdict';
import { workoutsText } from '@/domain/workouts';
import { Roll } from '@/ui/Roll';
import { fresh, slideX, slideY } from '@/ui/slide';
import { Tick } from '@/ui/Tick';
import { TONE, type Tone } from '@/ui/tone';
import { useWaking } from './waking';

/** Every tile of Home rises into place, one after the other. */
export function Rise({ order, className, children }: { order: number; className?: string; children: ReactNode }) {
  const waking = useWaking();
  return (
    <div className={clsx('rise', className)} {...fresh(waking)} style={{ transitionDelay: `${0.06 + order * 0.07}s` }}>
      {children}
    </div>
  );
}

/** Today's four pillars, and only today's. Each tile is a small live chart and opens its trend. */
export const Tiles = memo(function Tiles({ now }: { now: Date }) {
  const { history, targets } = useMe();
  const still = !useWaking();
  const seen = useMemo(() => {
    const today = todaySoFar(history, now);
    const days = (id: 'steps' | 'sleep') => lastSeven(now, (d) => pointFor(history, id, d, toDay(now)).value);
    return {
      ...today,
      stepDays: [...days('steps').slice(0, -1), today.steps],
      sleepDays: days('sleep'),
      moved: lastSeven(now, (d) => moved(history, d)),
      workouts: workoutsText(history.health.get(toDay(now))?.workouts ?? []),
      week: summariseWeek(history, toDay(now), now),
    };
  }, [history, now]);
  const { steps, sleepMinutes, checkIn, week, workouts } = seen;
  const food = checkIn && history.results.get(checkIn.day)!;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2.5">
      <Rise order={0} className="col-span-full">
        <Tile tone="steps">
          <Head name="Steps">
            <Reached on={steps !== null && verdict('steps', steps, targets).hit} tone="steps" />
            of {formatNumber(targets.steps)}
          </Head>
          <div className="mt-2 flex items-end justify-between gap-4">
            {steps !== null ? <Roll text={formatNumber(steps)} still={still} delay={0.15} className="text-4xl font-semibold" /> : <Nothing />}
            <MiniBars values={seen.stepDays} goal={targets.steps} tone="steps" className="h-16 min-w-0 max-w-32 flex-1" delay={0.25} />
          </div>
        </Tile>
      </Rise>
      <Rise order={1}>
        <Tile tone="sleep">
          <Head name="Sleep" />
          <MiniBars values={seen.sleepDays} goal={targets.sleepMinutes} tone="sleep" className="mt-3 h-12" delay={0.35} />
          <p className="mt-3 text-2xl leading-[1.1] font-semibold">{sleepMinutes !== null ? <Roll text={formatMinutes(sleepMinutes)} still={still} delay={0.25} /> : <Nothing />}</p>
          <p className="mt-1 text-sm text-quiet">
            <Reached on={sleepMinutes !== null && verdict('sleepMinutes', sleepMinutes, targets).hit} tone="sleep" />
            of {formatMinutes(targets.sleepMinutes)}
          </p>
        </Tile>
      </Rise>
      <Rise order={2}>
        <Tile tone="exercise">
          <Head name="Exercise" />
          <Pulse days={seen.moved} />
          <p className="mt-3 text-2xl leading-[1.1] font-semibold tracking-tight">{checkIn ? exerciseWord(checkIn) : workouts || <Nothing />}</p>
          {checkIn && workouts && <p className="mt-1 text-sm text-soft">{workouts}</p>}
          <p className="mt-1 text-sm text-quiet">
            {week.exercise.value} of {week.exercise.goal} this week
          </p>
        </Tile>
      </Rise>
      <Rise order={3} className="col-span-full">
        <Tile tone="food">
          <div className="flex items-baseline justify-between gap-3">
            <Head name="Food" />
            {food ? (
              <span className="text-sm whitespace-nowrap text-quiet">
                <Roll text={String(food.food)} still={still} delay={0.35} className="text-xl font-semibold text-text" /> points, goal {targets.foodPoints}
              </span>
            ) : (
              <span className="text-sm text-quiet">goal {targets.foodPoints} points</span>
            )}
          </div>
          <FoodBars levels={food?.levels} />
        </Tile>
      </Rise>
    </div>
  );
});

const exerciseWord = (c: CheckIn): string => {
  if (c.exercise === 'done') return TYPE_LABEL[c.exerciseType ?? 'cardio'];
  return c.exercise === 'rest' ? 'Rest day' : 'None';
};

const Tile = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <Link to={`/stats#${tone}`} className={clsx('press block h-full rounded-tile glass p-4', TONE[tone].glow)}>
    {children}
  </Link>
);

/** Draws itself the moment a goal is reached. A goal that was reached before keeps its tick. */
function Reached({ on, tone }: { on: boolean; tone: Tone }) {
  const waking = useWaking();
  const [before] = useState(on);
  return on && <Tick still={before && !waking} delay={before ? 0.9 : 0.3} className={clsx('mr-1.5 inline align-[-0.12em] text-base', TONE[tone].icon)} />;
}

const Head = ({ name, children }: { name: string; children?: ReactNode }) => (
  <p className="flex items-baseline justify-between gap-3">
    <span className="font-medium">{name}</span>
    {children && <span className="text-sm text-quiet">{children}</span>}
  </p>
);

const Nothing = () => <span className="text-lg font-normal tracking-normal text-quiet">Nothing yet</span>;

/** Seven small bars. The last one is today. */
function MiniBars({ values, goal, tone, className, delay }: { values: (number | null)[]; goal: number; tone: Tone; className: string; delay: number }) {
  const waking = useWaking();
  const top = Math.max(goal, ...values.map((v) => v ?? 0));
  return (
    <span aria-hidden className={clsx('flex items-stretch justify-between gap-0.5', className)}>
      {values.map((v, i) => (
        <span key={i} className={clsx('relative w-2.5 min-w-1', v && 'overflow-hidden rounded-b-bar')}>
          {v ? (
            <span
              className={clsx('slide spring-move absolute inset-0 rounded-bar', i === values.length - 1 ? TONE[tone].fill : TONE[tone].dim)}
              {...fresh(waking)}
              style={{ ...slideY(`${(1 - v / top) * 100}%`, '100%'), transitionDelay: waking ? `${delay + i * 0.05}s` : undefined }}
            />
          ) : (
            <span className="absolute inset-x-0 bottom-0 h-0.75 rounded-full bg-line" />
          )}
        </span>
      ))}
    </span>
  );
}

/** One beat for every day with exercise. */
function Pulse({ days }: { days: boolean[] }) {
  const waking = useWaking();
  const line = days.reduce(
    (d, on, i) => `${d}${on ? ` L${i * 20 + 5} 24 L${i * 20 + 8} 5 L${i * 20 + 12} 42 L${i * 20 + 15} 24` : ''} L${(i + 1) * 20} 24`,
    'M2 24',
  );
  return (
    <svg viewBox="0 0 142 48" className={clsx('mt-3 h-12 w-full', days.some(Boolean) ? 'text-exercise' : 'text-line')} fill="none" preserveAspectRatio="none" aria-hidden>
      <motion.path
        d={line}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={waking ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.4 }}
      />
    </svg>
  );
}

const FOOD_NAME: Record<FoodKey, string> = { protein: 'Protein', fiber: 'Fiber', starch: 'Starch', hunger: 'Hunger', fun: 'Fun', milk: 'Milk', water: 'Water' };
/** A full bar is on target, whichever way the target goes. */
const FULLNESS: Record<Level, number> = { on: 1, close: 0.6, off: 0.14 };
const LEVEL_WORD: Record<Level, string> = { on: 'on target', close: 'close', off: 'off target' };

function FoodBars({ levels }: { levels?: Record<FoodKey, Level> }) {
  const waking = useWaking();
  return (
    <span className="@container mt-3 block">
    <span className="grid grid-cols-3 gap-x-1.5 gap-y-2.5 @min-[17rem]:grid-cols-6">
      {FOOD_KEYS.filter((k) => k !== 'hunger').map((k, i) => (
        <span key={k} className="text-center text-xs tracking-tight text-quiet">
          <span aria-hidden className="mb-1.5 block h-1.75 overflow-hidden rounded-full bg-line">
            {levels && (
              <span
                className="slide spring-fill block size-full rounded-full bg-food"
                {...fresh(waking)}
                style={{ ...slideX(`${(FULLNESS[levels[k]] - 1) * 100}%`, '-101%'), transitionDelay: waking ? `${0.5 + i * 0.06}s` : undefined }}
              />
            )}
          </span>
          {FOOD_NAME[k]}
          {levels && <span className="sr-only"> {LEVEL_WORD[levels[k]]}, </span>}
        </span>
      ))}
    </span>
    </span>
  );
}
