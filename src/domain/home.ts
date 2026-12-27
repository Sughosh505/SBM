import { addDays, diffDays, OPEN_HOUR, openDay, toDay, weekStart, type Day } from './day';
import { formatTime } from './format';
import type { History } from './history';
import { pointFor } from './stats';
import type { CheckIn } from './types';

export interface TodaySoFar {
  /** Null while nothing is known yet. Yesterday never stands in for today. */
  steps: number | null;
  sleepMinutes: number | null;
  checkIn: CheckIn | null;
}

/** What Home shows about today: the watch as the day goes on, and the check-in once it is there. */
export function todaySoFar(h: History, now: Date): TodaySoFar {
  const today = toDay(now);
  const steps = pointFor(h, 'steps', today, today).value;
  const watch = h.health.get(today)?.steps ?? null;
  return {
    // Someone who typed their steps and walks on sees the watch again once it has counted more.
    steps: steps === null ? watch : Math.max(steps, watch ?? 0),
    sleepMinutes: pointFor(h, 'sleep', today, today).value,
    checkIn: h.byDay.get(today) ?? null,
  };
}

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
