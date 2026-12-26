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
  connect: () => Promise<void>;
}

const NONE: Watch = { link: null, state: 'rest', read: async () => {}, connect: async () => {} };
const Context = createContext<Watch>(NONE);
export const useWatch = (): Watch => useContext(Context);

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
  const { profile, history, weights } = useMe();
  const { reminders } = profile;
  const plan = useCallback(async () => {
    // Once, after the first setup. Later the Reminders page asks, when someone goes there.
    if (!localStorage.getItem(ASKED) && Object.values(reminders).some((r) => r.on)) {
      localStorage.setItem(ASKED, '1');
      if ((await mayRemind()) === 'ask') await askToRemind();
    }
    clearShown();
    const done = new Set(history.byDay.keys());
    const weighed = new Set(weights.map((w) => w.day));
    await setReminders(planReminders({ now: new Date(), settings: reminders, done, weighed }));
  }, [reminders, history, weights]);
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

  return useMemo(() => ({ link, state, read, connect }), [link, state, read, connect]);
}

/** Everything that goes on between SBM and the phone while someone is signed in. Nothing in a browser. */
export function PhoneLink({ children }: { children: ReactNode }) {
  useReminders();
  return <Context value={useWatchReader()}>{children}</Context>;
}
