import { CaretLeftIcon, CaretRightIcon, CheckIcon, StarIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { timeWay, useWay } from '@/app/way';
import { useMe } from '@/data/me';
import { addDays, toDay, weekday, weekStart, type Day } from '@/domain/day';
import { formatMinutes, formatNumber, longDate, weekLabel, weekRange } from '@/domain/format';
import { summariseWeek, type Effort, type WeekSummary } from '@/domain/history';
import { weeksBack } from '@/domain/home';
import { STAR_KEYS, type DayResult } from '@/domain/score';
import { Arrive } from '@/ui/Arrive';
import { IconButton } from '@/ui/Button';
import { Pager } from '@/ui/Pager';
import { Roll } from '@/ui/Roll';
import { slideX } from '@/ui/slide';
import { MOVE } from '@/ui/springs';
import { TONE, type Tone } from '@/ui/tone';
import { landsAt } from './StarCounter';

interface Props {
  now: Date;
  /** The day whose details are open. */
  opened: Day | null;
  onOpen: (day: Day) => void;
  /** The day whose stars are flying into the counter right now. */
  landing: Day | null;
}

function useWeek(now: Date, back: number): WeekSummary {
  const { history } = useMe();
  return useMemo(() => summariseWeek(history, addDays(weekStart(toDay(now)), -7 * back), now), [history, now, back]);
}

/** Seven days at a time, back to the week the person joined. */
export function Week({ now, opened, onOpen, landing }: Props) {
  const { history } = useMe();
  const [back, setBack] = useState(0);
  const last = weeksBack(history, now);
  const week = useWeek(now, back);
  const way = useWay(week.monday, timeWay);

  return (
    <section aria-labelledby="week" className="mt-9">
      <div className="-mx-3 flex items-center justify-between">
        <IconButton label="Earlier week" disabled={back >= last} onClick={() => setBack(back + 1)}>
          <CaretLeftIcon weight="bold" />
        </IconButton>
        <div className="text-center" aria-live="polite">
          <Arrive key={week.monday} way={way} from={20}>
            <h2 id="week" className="text-xl leading-tight font-semibold tracking-tight">
              {weekLabel(week.monday, now)}
            </h2>
            <p className="text-sm text-quiet">{weekRange(week.monday)}</p>
          </Arrive>
        </div>
        <IconButton label="Later week" disabled={back <= 0} onClick={() => setBack(back - 1)}>
          <CaretRightIcon weight="bold" />
        </IconButton>
      </div>

      <Pager
        back={back}
        last={last}
        onBack={setBack}
        className="-mx-1 mt-3"
      >
        {(b) => <Days back={b} now={now} opened={opened} onOpen={onOpen} landing={landing} />}
      </Pager>
      <EffortTile week={week} />
    </section>
  );
}

function Days({ back, now, opened, onOpen, landing }: Props & { back: number }) {
  const week = useWeek(now, back);
  return (
    <ul className="grid grid-cols-7 gap-1.5 px-1 py-1">
      {week.days.map(({ day, status, result }) => {
        const quiet = status === 'upcoming' || status === 'before';
        return (
          <li key={day}>
            <motion.button
              type="button"
              layoutId={`day-${day}`}
              layoutDependency={opened}
              transition={MOVE}
              style={{ borderRadius: 18 }}
              disabled={quiet}
              onClick={() => onOpen(day)}
              aria-label={`${longDate(day)}, ${STATUS[status](result)}`}
              className={clsx(
                'grid w-full place-items-center pt-2.5 pb-3 focus-visible:-outline-offset-3',
                status === 'open' ? 'bg-raised' : quiet ? 'bg-transparent' : 'glass',
              )}
            >
              {/* Gone while the day is open, and back once it has shrunk to its own size again. */}
              <span className={clsx('flex flex-col items-center gap-2', opened === day ? 'opacity-0' : 'transition-opacity delay-240 duration-140')}>
                <span className={clsx('text-sm leading-tight', status === 'open' ? 'text-text' : 'text-quiet')}>{'MTWTFSS'[weekday(day)]}</span>
                <span className={clsx('font-mono text-sm leading-tight tracking-tight', quiet ? 'text-quiet' : 'font-medium text-text')}>{Number(day.slice(8))}</span>
                <Dots result={result} quiet={quiet} landing={day === landing} />
              </span>
            </motion.button>
          </li>
        );
      })}
    </ul>
  );
}

const STATUS: Record<WeekSummary['days'][number]['status'], (r: DayResult | null) => string> = {
  done: (r) => `${r!.starCount} of 4 stars`,
  open: () => 'open now',
  missed: () => 'nothing logged',
  upcoming: () => 'still to come',
  before: () => 'before you joined',
};

/** One dot for every star, always in the same place. */
const Dots = ({ result, quiet, landing }: { result: DayResult | null; quiet: boolean; landing: boolean }) => {
  const earned = STAR_KEYS.filter((k) => result?.stars[k]);
  return (
    <span aria-hidden className={clsx('grid grid-cols-2 gap-1', quiet && 'invisible')}>
      {STAR_KEYS.map((k) => (
        <span key={k} className={clsx('size-2 rounded-full', earned.includes(k) && !landing ? TONE[k].fill : 'bg-line')}>
          {landing && earned.includes(k) && (
            <span className={clsx('light-up block size-full rounded-full', TONE[k].fill)} data-fresh="" style={{ transitionDelay: `${landsAt(earned.indexOf(k))}s` }} />
          )}
        </span>
      ))}
    </span>
  );
};

/** The daily goals, and how far the week is with each of them. */
function EffortTile({ week }: { week: WeekSummary }) {
  const t = week.targets;
  const count = (n: number) => formatNumber(n);
  const rows: { tone: Tone; name: string; goal: string; effort: Effort; show: (n: number) => string; unit?: string }[] = [
    { tone: 'sleep', name: 'Sleep', goal: `${formatMinutes(t.sleepMinutes)} a night`, effort: week.sleep, show: formatMinutes },
    { tone: 'steps', name: 'Steps', goal: `${count(t.steps)} a day`, effort: week.steps, show: count },
    { tone: 'exercise', name: 'Exercise', goal: `${t.exerciseDays} ${t.exerciseDays === 1 ? 'day' : 'days'} a week`, effort: week.exercise, show: count, unit: 'days' },
    { tone: 'food', name: 'Food', goal: `${t.foodPoints} points a day`, effort: week.food, show: count, unit: 'points' },
  ];
  return (
    <div className="mt-2.5 rounded-tile glass px-5 pt-4 pb-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">Weekly effort</h3>
        <p className="flex items-center gap-1.5 text-soft">
          <StarIcon weight="fill" className="text-food" aria-hidden />
          <Roll text={String(week.stars)} still className="font-semibold text-text" />
          {week.stars === 1 ? 'star' : 'stars'}
        </p>
      </div>
      <ul className="mt-2 flex flex-col">
        {rows.map(({ tone, name, goal, effort, show, unit }) => (
          <li key={name} className="pt-3">
            <div className="flex flex-wrap items-end justify-between gap-x-4">
              <p>
                <span className="font-medium">{name}</span> <span className="text-sm text-quiet">{goal}</span>
              </p>
              <p className="ml-auto flex items-baseline gap-1.5 text-sm text-quiet">
                {effort.reached && <CheckIcon weight="bold" className={clsx('self-center text-base', TONE[tone].icon)} aria-label="reached" />}
                <Roll text={show(effort.value)} still className="text-base font-semibold text-text" />
                <span>
                  of {show(effort.goal)}
                  {unit && <span className="sr-only"> {unit}</span>}
                </span>
              </p>
            </div>
            <span aria-hidden className="mt-2 block h-1.75 overflow-hidden rounded-full bg-line">
              <span
                className={clsx('slide spring-fill block size-full rounded-full', TONE[tone].fill)}
                style={slideX(`${(Math.min(1, effort.value / effort.goal || 0) - 1) * 100}%`)}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
