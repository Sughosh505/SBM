import { addDays, diffDays, OPEN_HOUR, openDay, toDay, weekStart, type Day } from './day';
import { formatTime, relativeDay } from './format';
import type { History } from './history';
import { pointFor } from './stats';
import type { CheckIn } from './types';

/** A tile shows the newest day it knows something about, at most this many days back. */
const LOOK_BACK = 7;

export interface Newest<T> {
  day: Day;
  value: T;
  /** "yesterday" or "on Tuesday". Null for today, which needs no words. */
  when: string | null;
}

function newest<T>(now: Date, read: (day: Day) => T | null | undefined): Newest<T> | null {
  for (let ago = 0; ago < LOOK_BACK; ago++) {
    const day = addDays(toDay(now), -ago);
    const value = read(day) ?? null;
    if (value !== null) return { day, value, when: ago === 0 ? null : relativeDay(day, now) };
  }
  return null;
}

/** Steps or sleep, from a check-in or straight from the watch. */
export const newestMeasure = (h: History, id: 'steps' | 'sleep', now: Date): Newest<number> | null =>
  newest(now, (day) => pointFor(h, id, day, toDay(now)).value);

export const newestCheckIn = (h: History, now: Date): Newest<CheckIn> | null => newest(now, (day) => h.byDay.get(day));

/** The last seven days up to today, for the small charts. */
export const lastSeven = <T>(now: Date, read: (day: Day) => T): T[] =>
  Array.from({ length: 7 }, (_, i) => read(addDays(toDay(now), i - 6)));

export interface CheckInCard {
  day: Day;
  /** `first` is before the very first evening, when nothing can be answered yet. */
  state: 'first' | 'open' | 'done';
  note: string;
}

export function checkInCard(h: History, now: Date): CheckInCard {
  const day = openDay(now);
  const evening = day === toDay(now);
  const hour = formatTime(`${OPEN_HOUR}:00`);
  if (day < h.firstDay) return { day, state: 'first', note: `Your first check-in opens at ${hour}` };
  if (h.byDay.has(day)) return { day, state: 'done', note: `The next one opens at ${hour}${evening ? ' tomorrow' : ''}` };
  return { day, state: 'open', note: evening ? `For today. Open until ${hour} tomorrow` : `For yesterday. Open until ${hour}` };
}

/** How many weeks the person can look back. */
export const weeksBack = (h: History, now: Date): number =>
  Math.max(0, Math.round(diffDays(weekStart(h.firstDay), weekStart(toDay(now))) / 7));
