import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { formatMinutes, formatNumber, TYPE_LABEL } from '@/domain/format';
import { summariseWeek } from '@/domain/history';
import { lastSeven, newestCheckIn, newestMeasure } from '@/domain/home';
import { FOOD_KEYS, type FoodKey, type Level } from '@/domain/score';
import { pointFor } from '@/domain/stats';
import type { CheckIn } from '@/domain/types';
import { Roll } from '@/ui/Roll';
import { FILL, MOVE } from '@/ui/springs';
import { TONE, type Tone } from '@/ui/tone';
import { useWaking } from './waking';

/** Every tile of Home rises into place, one after the other. */
export function Rise({ order, className, children }: { order: number; className?: string; children: ReactNode }) {
  const waking = useWaking();
  return (
    <motion.div className={className} initial={waking ? { opacity: 0, y: 26 } : false} animate={{ opacity: 1, y: 0 }} transition={{ ...MOVE, delay: 0.06 + order * 0.07 }}>
      {children}
    </motion.div>
  );
}

/** Today's four pillars. Each tile is a small live chart and opens its trend. */
export function Tiles({ now }: { now: Date }) {
  const { history, targets } = useMe();
  const still = !useWaking();
  const seen = useMemo(() => {
    const day = <T,>(id: 'steps' | 'sleep', read: (v: number | null) => T) => lastSeven(now, (d) => read(pointFor(history, id, d, toDay(now)).value));
    return {
      steps: newestMeasure(history, 'steps', now),
      stepDays: day('steps', (v) => v),
      sleep: newestMeasure(history, 'sleep', now),
      sleepDays: day('sleep', (v) => v),
      checkIn: newestCheckIn(history, now),
      moved: lastSeven(now, (d) => history.byDay.get(d)?.exercise === 'done'),
      week: summariseWeek(history, toDay(now), now),
    };
  }, [history, now]);
  const { steps, sleep, checkIn, week } = seen;
  const food = checkIn && history.results.get(checkIn.day)!;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2.5">
      <Rise order={0} className="col-span-full">
        <Tile to="/stats#steps">
          <Head name="Steps" when={steps?.when} aside={`of ${formatNumber(targets.steps)}`} />
          <div className="mt-2 flex items-end justify-between gap-4">
            {steps ? <Roll text={formatNumber(steps.value)} still={still} delay={0.15} className="text-4xl font-semibold" /> : <Nothing />}
            <MiniBars values={seen.stepDays} goal={targets.steps} tone="steps" className="h-16 min-w-0 max-w-32 flex-1" delay={0.25} />
          </div>
        </Tile>
      </Rise>
      <Rise order={1}>
        <Tile to="/stats#sleep">
          <Head name="Sleep" when={sleep?.when} />
          <MiniBars values={seen.sleepDays} goal={targets.sleepMinutes} tone="sleep" className="mt-3 h-12" delay={0.35} />
          <p className="mt-3 text-2xl leading-[1.1] font-semibold">{sleep ? <Roll text={formatMinutes(sleep.value)} still={still} delay={0.25} /> : <Nothing />}</p>
          <p className="mt-1 text-sm text-quiet">of {formatMinutes(targets.sleepMinutes)}</p>
        </Tile>
      </Rise>
      <Rise order={2}>
        <Tile to="/stats#exercise">
          <Head name="Exercise" when={checkIn?.when} />
          <Pulse days={seen.moved} />
          <p className="mt-3 text-2xl leading-[1.1] font-semibold tracking-tight">{checkIn ? exerciseWord(checkIn.value) : <Nothing />}</p>
          <p className="mt-1 text-sm text-quiet">
            {week.exercise.value} of {week.exercise.goal} this week
          </p>
        </Tile>
      </Rise>
      <Rise order={3} className="col-span-full">
        <Tile to="/stats#food">
          <div className="flex items-baseline justify-between gap-3">
            <Head name="Food" when={checkIn?.when} />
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
}

const exerciseWord = (c: CheckIn): string => {
  if (c.exercise === 'done') return c.exerciseType === 'both' ? 'Strength, cardio' : TYPE_LABEL[c.exerciseType ?? 'cardio'];
  return c.exercise === 'rest' ? 'Rest day' : 'None';
};

const Tile = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="press block h-full rounded-tile bg-tile p-4">
    {children}
  </Link>
);

const Head = ({ name, when, aside }: { name: string; when?: string | null; aside?: string }) => (
  <p className="flex items-baseline justify-between gap-3">
    <span className="font-medium">
      {name}
      {when && <span className="text-sm font-normal text-quiet"> {when}</span>}
    </span>
    {aside && <span className="text-sm text-quiet">{aside}</span>}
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
            <motion.span
              className={clsx('absolute inset-0 rounded-bar', i === values.length - 1 ? TONE[tone].fill : TONE[tone].dim)}
              initial={waking ? { y: '100%' } : false}
              animate={{ y: `${(1 - v / top) * 100}%` }}
              transition={{ ...MOVE, delay: waking ? delay + i * 0.05 : 0 }}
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
              <motion.span
                className="block size-full rounded-full bg-food"
                initial={waking ? { x: '-101%' } : false}
                animate={{ x: `${(FULLNESS[levels[k]] - 1) * 100}%` }}
                transition={{ ...FILL, delay: waking ? 0.5 + i * 0.06 : 0 }}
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
