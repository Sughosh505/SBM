import { WatchIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useNow } from '@/app/now';
import { readsAny, useWatch } from '@/app/PhoneLink';
import { useMe } from '@/data/me';
import { addDays, toDay } from '@/domain/day';
import { formatMinutes, formatNumber, relativeDay } from '@/domain/format';
import type { HealthDay } from '@/domain/types';
import { workoutsText } from '@/domain/workouts';
import { Health, type WatchLink } from '@/native/health';
import { native } from '@/native/phone';
import { Button } from '@/ui/Button';
import { Roll } from '@/ui/Roll';
import { OUT } from '@/ui/springs';
import { Tick } from '@/ui/Tick';
import { Ask, SubPage, Waiting } from './parts';

const openHealth = () => void Health.open().catch(() => {});

/** Where steps, sleep and workouts come from, and whether they arrive. */
export function Watch() {
  const { link, connect } = useWatch();
  const [asked, setAsked] = useState(false);
  const ask = async () => {
    await connect();
    setAsked(true);
  };

  return (
    <SubPage title="Watch">
      <p className="mt-1.5 text-soft">SBM reads your steps, your sleep and your workouts from Health Connect, where your watch app puts them. It reads nothing else, and writes nothing.</p>
      <Waiting />
      {!native && <Ask title="Only in the Android app">A browser cannot read a watch. You can still answer everything in the check-in yourself.</Ask>}
      {link?.available === 'no' && <Ask title="Not on this phone">This phone does not have Health Connect. You can still answer everything in the check-in yourself.</Ask>}
      {link?.available === 'install' && (
        <Ask title="Health Connect is missing" action="Get Health Connect" onClick={openHealth}>
          It is a free app by Google. Install it, then come back here.
        </Ask>
      )}
      {link?.available === 'yes' && (
        <>
          {readsAny(link) && <Numbers />}
          {missing(link).length > 0 && (
            <Ask title={readsAny(link) ? `SBM may not read your ${missing(link).join(' and ')}` : 'Connect your watch'} action="Allow" onClick={() => void ask()}>
              {asked ? 'It is still not allowed. You can also allow it in Health Connect, under app permissions.' : 'Android asks you what SBM may read. Allow steps, sleep and exercise.'}
            </Ask>
          )}
          <Setup />
          <Button look="quiet" className="mt-5" onClick={openHealth}>
            Open Health Connect
          </Button>
        </>
      )}
    </SubPage>
  );
}

const missing = (link: WatchLink) => (['steps', 'sleep', 'workouts'] as const).filter((what) => !link[what]);

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** What the watch says about today, and that it was read just now. */
function Numbers() {
  const { history } = useMe();
  const { state, read, link } = useWatch();
  const now = useNow();
  const today = toDay(now);
  const reading = state === 'reading';
  // The newest day that says anything. A watch that was not worn yet today has not failed.
  const newest = (say: (h: HealthDay) => string | false) => {
    for (let i = 0; i < 30; i++) {
      const day = addDays(today, -i);
      const known = history.health.get(day);
      const text = known && say(known);
      if (text) return { day, text };
    }
    return null;
  };
  const rows = [
    { label: 'Steps', seen: newest((h) => h.steps !== null && formatNumber(h.steps)), show: link?.steps },
    { label: 'Sleep', seen: newest((h) => h.sleepMinutes !== null && formatMinutes(h.sleepMinutes)), show: link?.sleep },
    { label: 'Workouts', seen: newest((h) => !!h.workouts?.length && workoutsText(h.workouts)), show: link?.workouts, words: true },
  ].filter((r) => r.show);

  return (
    <>
      <div className="mt-5 flex items-center gap-4">
        <Ring state={state} />
        <output className="flex-1 font-semibold">{reading ? 'Reading your watch' : state === 'failed' ? 'That did not work' : 'Up to date'}</output>
        <button type="button" onClick={() => void read()} disabled={reading} className="press min-h-12 rounded-full glass px-5 font-medium">
          Read again
        </button>
      </div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {rows.map(({ label, seen, words }) => (
          <li key={label} className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 rounded-tile glass px-5 py-3">
            <span>
              <span className="block text-soft">{label}</span>
              <span className="block text-sm text-quiet">{seen ? capital(relativeDay(seen.day, now)) : 'Nothing in the last 30 days'}</span>
            </span>
            {seen && (words ? <span className="font-semibold">{seen.text}</span> : <Roll text={seen.text} className="text-2xl font-semibold" />)}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Turns while the watch is read, then closes into a tick. */
function Ring({ state }: { state: 'rest' | 'reading' | 'done' | 'failed' }) {
  const done = state === 'done';
  return (
    <span aria-hidden className="relative grid size-14 shrink-0 place-content-center text-2xl">
      <svg viewBox="0 0 56 56" className="absolute inset-0" fill="none">
        <circle cx="28" cy="28" r="25" stroke="var(--color-line)" strokeWidth="4" />
        <motion.circle
          key={state}
          cx="28"
          cy="28"
          r="25"
          stroke="var(--color-steps)"
          strokeWidth="4"
          strokeLinecap="round"
          initial={{ pathLength: state === 'reading' || done ? 0.25 : 0, opacity: state === 'reading' || done ? 1 : 0, rotate: 0 }}
          animate={done ? { pathLength: 1, rotate: 180 } : state === 'reading' ? { rotate: 360 } : {}}
          transition={state === 'reading' ? { duration: 1.2, ease: 'linear', repeat: Infinity } : { duration: 0.5, ease: OUT }}
        />
      </svg>
      {done ? <Tick className="text-3xl text-steps" delay={0.2} /> : <WatchIcon className="text-soft" />}
    </span>
  );
}

/** The part that no app can do for them: the watch's own app has to share. */
const Setup = () => (
  <section className="mt-7">
    <h2 className="font-semibold">If something is missing</h2>
    <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-soft marker:text-quiet">
      <li>Open the app of your watch, such as Samsung Health or OHealth.</li>
      <li>Find Health Connect in its settings, and let it share steps, sleep and exercise.</li>
      <li>Start a workout on the watch when you train. A walk counts as steps, not as exercise.</li>
      <li>Sync the watch, then come back here.</li>
    </ol>
  </section>
);
