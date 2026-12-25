import { CloudSlashIcon, StarIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useMe } from '@/data/me';
import type { Day } from '@/domain/day';
import { weekdayName } from '@/domain/format';
import { streak } from '@/domain/history';
import { shares, STAR_KEYS, type StarKey } from '@/domain/score';
import { success } from '@/native/haptics';
import { Button } from '@/ui/Button';
import { CountUp } from '@/ui/CountUp';
import { QuestionTitle } from '@/ui/Flow';
import { FILL, POP } from '@/ui/springs';
import { TONE } from '@/ui/tone';
import type { Landing } from '../home/StarCounter';
import { Confetti } from './Confetti';

const NAME: Record<StarKey, string> = { sleep: 'Sleep', steps: 'Steps', exercise: 'Exercise', food: 'Food' };
const HEAD = ['No stars this time', 'One star today', 'Two stars today', 'Three stars today', 'All four stars'];

/** The four bars of the SBM mark, filled by this day. */
export function Celebration({ day, onlyHere, onDone }: { day: Day; onlyHere: boolean; onDone: (stars: Landing[]) => void }) {
  const { history } = useMe();
  const c = history.byDay.get(day)!;
  const r = history.results.get(day)!;
  const full = shares(c, r);
  const run = streak(history, day);
  useEffect(success, []);
  const spots = useRef(new Map<StarKey, HTMLElement>());
  /** The stars fly on from exactly where they are now. */
  const takeOff = () =>
    onDone(
      STAR_KEYS.filter((k) => r.stars[k]).map((key) => {
        const box = spots.current.get(key)!.getBoundingClientRect();
        return { key, x: box.left + box.width / 2, y: box.top + box.height / 2 };
      }),
    );

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden px-5 pt-(--edge-top) pb-(--edge-bottom)">
      {r.starCount === 4 && <Confetti />}
      <QuestionTitle className="mt-10">{HEAD[r.starCount]}</QuestionTitle>
      <p className="mt-2 text-lg text-soft">
        {run > 1 ? `${weekdayName(day)}, ${run} days in a row` : `Your ${weekdayName(day)} is saved`}
      </p>

      <div className="flex min-h-72 flex-1 items-stretch justify-between gap-4 py-8">
        {STAR_KEYS.map((k, i) => (
          <div key={k} className="flex flex-1 flex-col items-center gap-3">
            <motion.span
              ref={(el) => {
                if (el) spots.current.set(k, el);
              }}
              className="text-3xl"
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ ...POP, delay: 0.45 + i * 0.12 }}
            >
              <StarIcon
                weight={r.stars[k] ? 'fill' : 'regular'}
                className={r.stars[k] ? TONE[k].icon : 'text-edge'}
                aria-label={r.stars[k] ? `${NAME[k]}: star earned` : `${NAME[k]}: no star`}
              />
            </motion.span>
            <div className="relative w-full max-w-16 flex-1 overflow-hidden rounded-field bg-tile">
              <motion.span
                className={clsx('absolute inset-0 rounded-field', TONE[k].fill)}
                initial={{ y: '100%' }}
                animate={{ y: `${(1 - full[k]) * 100}%` }}
                transition={{ ...FILL, delay: 0.1 + i * 0.08 }}
              />
            </div>
            <span className="text-sm text-soft">{NAME[k]}</span>
          </div>
        ))}
      </div>

      <p className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-lg text-soft">Day score</span>
        <CountUp to={r.score} className="figure text-4xl font-semibold" />
      </p>
      {onlyHere && (
        <p className="mt-3 flex items-center gap-2 text-soft">
          <CloudSlashIcon className="shrink-0 text-xl" aria-hidden />
          Saved on this phone. It will be sent when there is internet.
        </p>
      )}
      <Button className="mt-5" onClick={takeOff}>
        Continue
      </Button>
    </main>
  );
}
