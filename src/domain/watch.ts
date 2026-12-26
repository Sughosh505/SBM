import { addDays, OPEN_HOUR, toDay, type Day } from './day';
import type { HealthDay } from './types';

/** What Health Connect says, as src/native/health.ts gets it. */
export interface WatchReading {
  /** A day that nothing was recorded on is missing, which is not the same as no steps. */
  steps: { day: Day; steps: number }[];
  /** Sleeps, in milliseconds. Phone and watch may both report the same night. */
  sleep: { start: number; end: number }[];
}

/** Today and the days before it that are read every time. */
export const WATCH_DAYS = 30;

const MINUTE = 60_000;
/** Longer than this is a sleep that nobody ended, not a night. */
const LONGEST = 24 * 60 * MINUTE;
/** The most steps that count as a day, as in the database. */
const MOST_STEPS = 200_000;

/** The day a sleep belongs to. One that ends after 6 pm is the start of the next night. */
function nightOf(end: number): Day {
  const t = new Date(end);
  return t.getHours() >= OPEN_HOUR ? addDays(toDay(t), 1) : toDay(t);
}

/** Minutes slept. Time that two of them share counts once. */
function slept(sleeps: { start: number; end: number }[]): number {
  let total = 0;
  let until = -Infinity;
  for (const { start, end } of sleeps.toSorted((a, b) => a.start - b.start)) {
    total += Math.max(0, end - Math.max(start, until));
    until = Math.max(until, end);
  }
  return Math.min(1440, Math.round(total / MINUTE));
}

/** One row for each of the last days that the watch knows something about. */
export function healthDays({ steps, sleep }: WatchReading, today: Day): HealthDay[] {
  const walked = new Map(steps.map((s) => [s.day, Math.min(MOST_STEPS, Math.max(0, Math.round(s.steps)))]));
  const nights = new Map<Day, { start: number; end: number }[]>();
  for (const one of sleep) {
    if (one.end <= one.start || one.end - one.start > LONGEST) continue;
    const day = nightOf(one.end);
    nights.set(day, [...(nights.get(day) ?? []), one]);
  }
  return Array.from({ length: WATCH_DAYS }, (_, i): HealthDay => {
    const day = addDays(today, i + 1 - WATCH_DAYS);
    const night = nights.get(day);
    return { day, steps: walked.get(day) ?? null, sleepMinutes: night ? slept(night) : null };
  }).filter((d) => d.steps !== null || d.sleepMinutes !== null);
}

/** Only the days on which the watch says something that is not known yet. */
export function newDays(known: readonly HealthDay[], read: readonly HealthDay[]): HealthDay[] {
  const before = new Map(known.map((h) => [h.day, h]));
  return read.filter((d) => {
    const k = before.get(d.day);
    return (d.steps !== null && d.steps !== k?.steps) || (d.sleepMinutes !== null && d.sleepMinutes !== k?.sleepMinutes);
  });
}
