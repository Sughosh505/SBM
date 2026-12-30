import { StarIcon, WatchIcon, XIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useBack } from '@/app/back';
import { useMe } from '@/data/me';
import { openDay, toDay, type Day } from '@/domain/day';
import { formatMinutes, formatNumber, HUNGER_LABEL, INTENSITY_LABEL, longDate, TYPE_LABEL } from '@/domain/format';
import { FOOD_KEYS, STAR_KEYS, type DayResult, type FoodKey, type Level, type StarKey } from '@/domain/score';
import type { CheckIn, HealthDay } from '@/domain/types';
import { workoutsText } from '@/domain/workouts';
import { SHORT } from '@/features/checkin/labels';
import { Button, IconButton } from '@/ui/Button';
import { MOVE } from '@/ui/springs';
import { TONE } from '@/ui/tone';

interface Props {
  day: Day | null;
  now: Date;
  onClose: () => void;
  onCheckIn: () => void;
}

/** A day of the week row, grown into everything that was logged. */
export const DayPanel = ({ day, ...rest }: Props) => <AnimatePresence>{day && <Panel key={day} day={day} {...rest} />}</AnimatePresence>;

function Panel({ day, now, onClose, onCheckIn }: Props & { day: Day }) {
  const { history } = useMe();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const present = useIsPresent();
  useBack(onClose, present);
  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    heading.current?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  // Home works again the moment the day starts to shrink.
  useEffect(() => {
    if (present) return;
    const el = dialog.current!;
    el.close();
    el.setAttribute('open', '');
  }, [present]);

  const checkIn = history.byDay.get(day);
  const result = history.results.get(day);
  const open = day === openDay(now);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={clsx('fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-text backdrop:bg-transparent', !present && 'pointer-events-none')}
    >
      <motion.button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 size-full cursor-default bg-page/75"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-md items-center px-5 pt-(--edge-top) pb-(--edge-bottom)">
        <motion.section layoutId={`day-${day}`} transition={MOVE} style={{ borderRadius: 24 }} className="pointer-events-auto flex max-h-full w-full flex-col overflow-hidden glass-over">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.1, duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            className="flex min-h-0 flex-col"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 pt-2.5 pr-3 pl-5">
              <h2 ref={heading} id={id} tabIndex={-1} className="text-xl leading-tight font-semibold tracking-tight">
                {longDate(day)}
              </h2>
              <IconButton label="Close" onClick={onClose}>
                <XIcon weight="bold" />
              </IconButton>
            </header>
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what scrolls needs a stop for the keyboard */}
            <section aria-labelledby={id} tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 focus-visible:-outline-offset-3">
              {checkIn && result ? <Logged c={checkIn} r={result} watch={history.health.get(day)} /> : <Nothing open={open} today={day === toDay(now)} watch={history.health.get(day)} />}
              {open && (
                <Button look={checkIn ? 'light' : 'main'} className="mt-5" onClick={onCheckIn}>
                  {checkIn ? 'Change answers' : 'Start check-in'}
                </Button>
              )}
            </section>
          </motion.div>
        </motion.section>
      </div>
    </dialog>
  );
}

const NAME: Record<StarKey, string> = { sleep: 'Sleep', steps: 'Steps', exercise: 'Exercise', food: 'Food' };
const LEVEL: Record<Level, string> = { on: 'On target', close: 'Close', off: 'Off target' };

function exerciseText(c: CheckIn): string {
  if (c.exercise !== 'done') return c.exercise === 'rest' ? 'Rest day' : 'None';
  const kind = TYPE_LABEL[c.exerciseType ?? 'cardio'];
  return c.intensity ? `${kind}, ${INTENSITY_LABEL[c.intensity].toLowerCase()}` : kind;
}

const foodText = (k: FoodKey, c: CheckIn): string =>
  k === 'hunger' ? HUNGER_LABEL[c.hunger] : `${formatNumber(c[k])} of ${formatNumber(c.targets[k])}${k === 'water' ? ' litres' : ''}`;

function Logged({ c, r, watch }: { c: CheckIn; r: DayResult; watch?: HealthDay }) {
  const t = c.targets;
  const value: Record<StarKey, [string, string?]> = {
    sleep: [formatMinutes(c.sleepMinutes), `of ${formatMinutes(t.sleepMinutes)}`],
    steps: [formatNumber(c.steps), `of ${formatNumber(t.steps)}`],
    exercise: [exerciseText(c)],
    food: [`${r.food} points`, `of ${t.foodPoints}`],
  };
  return (
    <>
      <ul>
        {STAR_KEYS.map((k, i) => (
          <motion.li
            key={k}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...MOVE, delay: 0.1 + i * 0.05 }}
            className="flex min-h-13 items-center gap-3 border-line py-2 not-first:border-t"
          >
            <StarIcon
              weight={r.stars[k] ? 'fill' : 'regular'}
              className={clsx('shrink-0 text-2xl', r.stars[k] ? TONE[k].icon : 'text-edge')}
              aria-label={r.stars[k] ? 'Star' : 'No star'}
            />
            <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-soft">{NAME[k]}</span>
              <span className="ml-auto text-right">
                <span className="font-semibold">{value[k][0]}</span>
                {value[k][1] && <span className="text-sm text-quiet"> {value[k][1]}</span>}
              </span>
              {k === 'exercise' && !!watch?.workouts?.length && <OnWatch className="w-full justify-end text-sm">On your watch: {workoutsText(watch.workouts)}</OnWatch>}
            </span>
          </motion.li>
        ))}
      </ul>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...MOVE, delay: 0.3 }}>
        <table className="mt-1 w-full border-t border-line text-sm">
          <caption className="sr-only">Food, one row for each question</caption>
          <tbody>
            {FOOD_KEYS.map((k) => (
              <tr key={k}>
                <th scope="row" className="py-1 text-left font-normal text-quiet first:pt-1 in-first:pt-3">
                  {SHORT[k]}
                </th>
                <td className="px-2 py-1 text-right text-soft in-first:pt-3">{foodText(k, c)}</td>
                <td className="w-0 py-1 pl-2 whitespace-nowrap in-first:pt-3">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className={clsx('size-2 shrink-0 rounded-full', { on: 'bg-food', close: 'bg-food-dim', off: 'border border-edge' }[r.levels[k]])} />
                    {LEVEL[r.levels[k]]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-soft">Day score</span>
          <span className="figure text-2xl leading-none font-semibold">{r.score}</span>
        </p>
      </motion.div>
    </>
  );
}

const OnWatch = ({ className, children }: { className: string; children: ReactNode }) => (
  <span className={clsx('flex items-center gap-2 text-soft', className)}>
    <WatchIcon className="shrink-0 text-xl" aria-hidden />
    <span>{children}</span>
  </span>
);

function Nothing({ open, today, watch }: { open: boolean; today: boolean; watch?: HealthDay }) {
  const seen = [
    watch?.steps != null && `${formatNumber(watch.steps)} steps`,
    watch?.sleepMinutes != null && `${formatMinutes(watch.sleepMinutes)} of sleep`,
  ].filter(Boolean);
  return (
    <>
      <p className="pt-1 text-soft">{open ? `Nothing logged yet. This check-in is open until 6\u00a0pm${today ? ' tomorrow' : ''}.` : 'Nothing was logged this day.'}</p>
      {seen.length > 0 && <OnWatch className="mt-3">Your watch counted {seen.join(' and ')}.</OnWatch>}
      {!!watch?.workouts?.length && <OnWatch className="mt-3">On your watch: {workoutsText(watch.workouts)}</OnWatch>}
    </>
  );
}
