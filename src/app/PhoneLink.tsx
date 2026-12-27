import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { planReminders } from '@/domain/reminders';
import { healthDays, newDays, WATCH_DAYS } from '@/domain/watch';
import { askToRemind, clearShown, mayRemind, setReminders } from '@/native/alarms';
import { Health, type WatchLink } from '@/native/health';
import { native } from '@/native/phone';

export interface Watch {
  /** Null until Health Connect has answered, and always in a browser. */
  link: WatchLink | null;
  state: 'rest' | 'reading' | 'done' | 'failed';
  read: () => Promise<void>;
  /** Only today, and without a word: for numbers that move while someone looks at them. */
  follow: () => Promise<void>;
  connect: () => Promise<void>;
}

const NONE: Watch = { link: null, state: 'rest', read: async () => {}, follow: async () => {}, connect: async () => {} };
const Context = createContext<Watch>(NONE);
export const useWatch = (): Watch => useContext(Context);

/** How often the steps of today are read again while they are on screen. */
const EVERY = 10_000;

/** Keeps the steps of today moving for as long as this screen is open. */
export function useSteps() {
  const { follow } = useWatch();
  useEffect(() => {
    if (!native) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void follow();
    }, EVERY);
    return () => clearInterval(timer);
  }, [follow]);
}

const ASKED = 'sbm.asked';

/** Calls this now, whenever it changed, and whenever the app comes back. */
function useOnVisit(run: () => void) {
  useEffect(() => {
    if (!native) return;
    const look = () => {
      if (document.visibilityState === 'visible') run();
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [run]);
}

/** Keeps the reminders on this phone in step with the settings and with what is already done. */
function useReminders() {
  // Not the whole history, or every step would set all the alarms again.
  const { profile, checkIns, weights } = useMe();
  const { reminders } = profile;
  const plan = useCallback(async () => {
    // Once, after the first setup. Later the Reminders page asks, when someone goes there.
    if (!localStorage.getItem(ASKED) && Object.values(reminders).some((r) => r.on)) {
      localStorage.setItem(ASKED, '1');
      if ((await mayRemind()) === 'ask') await askToRemind();
    }
    clearShown();
    const done = new Set(checkIns.map((c) => c.day));
    const weighed = new Set(weights.map((w) => w.day));
    await setReminders(planReminders({ now: new Date(), settings: reminders, done, weighed }));
  }, [reminders, checkIns, weights]);
  useOnVisit(useCallback(() => void plan().catch(() => {}), [plan]));
}

/** Reads the watch whenever the app is opened or comes back, and saves what is new. */
function useWatchReader(): Watch {
  const { health, save, refresh } = useMe();
  const [link, setLink] = useState<WatchLink | null>(null);
  const [state, setState] = useState<Watch['state']>('rest');
  const known = useRef(health);
  useEffect(() => {
    known.current = health;
  }, [health]);
  const running = useRef<Promise<void>>(undefined);

  const read = useCallback(() => {
    if (!native) return Promise.resolve();
    // Two at once would send the same days twice.
    running.current ??= (async () => {
      try {
        const now = await Health.status();
        setLink(now);
        if (now.available !== 'yes' || !(now.steps || now.sleep)) {
          setState('rest');
          return;
        }
        setState('reading');
        const days = newDays(known.current, healthDays(await Health.read({ days: WATCH_DAYS }), toDay(new Date())));
        // Not waited for: the numbers are on screen at once, and go out when there is internet.
        // Saving stops whatever was loading, so everything is loaded again after it.
        if (days.length) save({ kind: 'health', days }).then(refresh, () => {});
        setState('done');
      } catch (error) {
        console.warn('The watch could not be read', error);
        setState('failed');
      } finally {
        running.current = undefined;
      }
    })();
    return running.current;
  }, [save, refresh]);

  const allowed = link?.available === 'yes' && (link.steps || link.sleep);
  const following = useRef(false);
  const follow = useCallback(async () => {
    if (!allowed || running.current || following.current) return;
    following.current = true;
    try {
      const today = toDay(new Date());
      // A single day also brings a part of yesterday's sleep, which would look like a short night.
      const seen = healthDays(await Health.read({ days: 1 }), today).filter((d) => d.day === today);
      const days = newDays(known.current, seen);
      if (days.length && !running.current) save({ kind: 'health', days }).then(refresh, () => {});
    } catch {
      // The next one is seconds away.
    } finally {
      following.current = false;
    }
  }, [allowed, save, refresh]);

  const connect = useCallback(async () => {
    try {
      setLink(await Health.connect());
    } catch {
      setState('failed');
      return;
    }
    await read();
  }, [read]);

  useOnVisit(useCallback(() => void read(), [read]));

  return useMemo(() => ({ link, state, read, follow, connect }), [link, state, read, follow, connect]);
}

/** Everything that goes on between SBM and the phone while someone is signed in. Nothing in a browser. */
export function PhoneLink({ children }: { children: ReactNode }) {
  useReminders();
  return <Context value={useWatchReader()}>{children}</Context>;
}
