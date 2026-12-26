import { useSyncExternalStore } from 'react';
import { configured } from '@/data/server';
import { OPEN_HOUR } from '@/domain/day';

/** A copy to try out is always in the evening, so the check-in is open whenever someone tries it. */
function read(): Date {
  const now = new Date();
  if (!configured && now.getHours() < OPEN_HOUR) now.setHours(OPEN_HOUR, 5, 0, 0);
  return now;
}

let current = read();
const listeners = new Set<() => void>();

function refresh() {
  current = read();
  for (const listener of listeners) listener();
}

/** The time, kept fresh to the minute, so 6 pm opens the next check-in without a restart. */
export const useNow = (): Date =>
  useSyncExternalStore(
    (listener) => {
      if (listeners.size === 0) {
        document.addEventListener('visibilitychange', refresh);
        timer = setInterval(refresh, 20_000);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          document.removeEventListener('visibilitychange', refresh);
          clearInterval(timer);
        }
      };
    },
    () => current,
  );

let timer: ReturnType<typeof setInterval>;
