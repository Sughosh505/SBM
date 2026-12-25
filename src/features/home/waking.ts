import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

/** Away for this long counts as opening the app again. */
const AWAY = 10 * 60_000;
let opening = 1;
let played = 0;
let left = 0;

function subscribe(changed: () => void) {
  const look = () => {
    if (document.visibilityState === 'hidden') left = Date.now();
    else if (left && Date.now() - left > AWAY) {
      opening++;
      changed();
    }
  };
  document.addEventListener('visibilitychange', look);
  return () => document.removeEventListener('visibilitychange', look);
}

/** Goes up by one each time the app is opened. */
export const useOpening = (): number => useSyncExternalStore(subscribe, () => opening);

/**
 * True the first time Home is shown after an opening. Coming back from another page finds it as it
 * was, so nobody has to watch the numbers run up ten times a day.
 */
export function useFirstLook(): boolean {
  const [first] = useState(() => opening !== played);
  useEffect(() => {
    played = opening;
  }, []);
  return first;
}

export const Waking = createContext(false);
export const useWaking = (): boolean => useContext(Waking);
