import { useSyncExternalStore } from 'react';

let current = new Date();
const listeners = new Set<() => void>();

function refresh() {
  current = new Date();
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
