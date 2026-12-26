import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useMe } from '@/data/me';
import { useSaver } from '@/data/saver';
import { formatTime } from '@/domain/format';
import { REMINDER_TEXT, timeProblem, type ReminderKind } from '@/domain/reminders';
import { Field } from '@/ui/Field';
import { Mark } from '@/ui/Mark';
import { SaveButton } from '@/ui/SaveButton';
import { Sheet } from '@/ui/Sheet';
import { MOVE } from '@/ui/springs';

export const REMINDER_NAME: Record<ReminderKind, string> = {
  checkin: 'Check-in',
  lastCall: 'Last call',
  weighIn: 'Weekly weigh-in',
  walk: 'Evening walk',
  water: 'Drink water',
  bedtime: 'Bedtime',
};

const NTH = ['First time', 'Second time', 'Third time'];

/** When one reminder rings, and what it will look like. Saving also switches it on. */
export function ReminderSheet({ kind, open, onClose }: { kind: ReminderKind; open: boolean; onClose: () => void }) {
  const { profile } = useMe();
  const [times, setTimes] = useState(profile.reminders[kind].times);
  const { state, run } = useSaver(onClose);
  const problem = timeProblem(kind, times);
  const save = () =>
    void run({ kind: 'profile', patch: { reminders: { ...profile.reminders, [kind]: { on: true, times: times.toSorted() } } } });

  return (
    <Sheet open={open} onClose={onClose} title={REMINDER_NAME[kind]} footer={<SaveButton state={state} disabled={problem !== null} onClick={save} />}>
      <Example kind={kind} time={times.find(Boolean) ?? ''} />
      <div className="mt-5">
        {times.map((time, i) => (
          <Field
            key={i}
            type="time"
            label={times.length > 1 ? NTH[i]! : 'Time'}
            value={time}
            error={i === times.length - 1 ? problem : null}
            onChange={(e) => setTimes(times.map((t, j) => (j === i ? e.target.value : t)))}
          />
        ))}
      </div>
    </Sheet>
  );
}

/** The reminder as Android shows it. Drops in again with a new time. */
function Example({ kind, time }: { kind: ReminderKind; time: string }) {
  const { title, body } = REMINDER_TEXT[kind];
  return (
    <figure className="relative overflow-hidden pt-1">
      <figcaption className="sr-only">What it looks like</figcaption>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={time}
          initial={{ y: '-110%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          transition={MOVE}
          className="flex w-full items-start gap-3.5 rounded-tile bg-raised p-4"
        >
          <span aria-hidden>
            <Mark className="mt-0.5 h-8 shrink-0" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex justify-between gap-3 text-sm text-quiet">
              <span>SBM</span>
              <span>{time && formatTime(time)}</span>
            </p>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-soft">{body}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </figure>
  );
}
