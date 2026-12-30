import { addDays, OPEN_HOUR, toDay, type Day } from './day';
import type { HealthDay, Workout } from './types';
import { isExercise, typeOf } from './workouts';

/** What Health Connect says, as src/native/health.ts gets it. */
export interface WatchReading {
  /** A day that nothing was recorded on is missing, which is not the same as no steps. */
  steps: { day: Day; steps: number }[];
  /** Sleeps, in milliseconds. Phone and watch may both report the same night. */
  sleep: { start: number; end: number }[];
  /** What was recorded as exercise, with Health Connect's number for its kind. Missing when SBM may not read it. */
  workouts?: Session[];
}

interface Session {
  kind: number;
  start: number;
  end: number;
}

/** Today and the days before it that are read every time. */
export const WATCH_DAYS = 30;

const MINUTE = 60_000;
/** Longer than this is a sleep or a workout that nobody ended. */
const LONGEST = 24 * 60 * MINUTE;
/** The most steps that count as a day, as in the database. */
const MOST_STEPS = 200_000;
/** The most workouts that are kept of a day, as in the database. */
const MOST_WORKOUTS = 20;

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

/**
 * The workouts of each day, which is the day they were started on. Two apps may both have recorded the same
 * one. Of those that share time only one counts: the one that says what it was, then the longest.
 */
function workoutsByDay(sessions: readonly Session[]): Map<Day, Workout[]> {
  const settles = (s: Session) => Number(typeOf([{ kind: s.kind, minutes: 0 }]) !== null);
  const kept: Session[] = [];
  const real = sessions.filter((s) => isExercise(s.kind) && s.end - s.start >= MINUTE && s.end - s.start <= LONGEST);
  for (const s of real.toSorted((a, b) => settles(b) - settles(a) || b.end - b.start - (a.end - a.start))) {
    if (!kept.some((k) => s.start < k.end && k.start < s.end)) kept.push(s);
  }
  const days = new Map<Day, Workout[]>();
  for (const { kind, start, end } of kept.toSorted((a, b) => a.start - b.start)) {
    const day = toDay(new Date(start));
    const before = days.get(day) ?? [];
    if (before.length < MOST_WORKOUTS) days.set(day, [...before, { kind, minutes: Math.round((end - start) / MINUTE) }]);
  }
  return days;
}

/** One row for each of the last days that the watch knows something about. */
export function healthDays({ steps, sleep, workouts }: WatchReading, today: Day): HealthDay[] {
  const walked = new Map(steps.map((s) => [s.day, Math.min(MOST_STEPS, Math.max(0, Math.round(s.steps)))]));
  const nights = new Map<Day, { start: number; end: number }[]>();
  for (const one of sleep) {
    if (one.end <= one.start || one.end - one.start > LONGEST) continue;
    const day = nightOf(one.end);
    nights.set(day, [...(nights.get(day) ?? []), one]);
  }
  const trained = workouts && workoutsByDay(workouts);
  return Array.from({ length: WATCH_DAYS }, (_, i): HealthDay => {
    const day = addDays(today, i + 1 - WATCH_DAYS);
    const night = nights.get(day);
    return { day, steps: walked.get(day) ?? null, sleepMinutes: night ? slept(night) : null, workouts: trained && (trained.get(day) ?? []) };
  }).filter((d) => d.steps !== null || d.sleepMinutes !== null || d.workouts);
}

const same = (a: readonly Workout[], b: readonly Workout[]) => a.length === b.length && a.every((w, i) => w.kind === b[i]!.kind && w.minutes === b[i]!.minutes);

/** Only the days on which the watch says something that is not known yet. */
export function newDays(known: readonly HealthDay[], read: readonly HealthDay[]): HealthDay[] {
  const before = new Map(known.map((h) => [h.day, h]));
  return read.filter((d) => {
    const k = before.get(d.day);
    return (d.steps !== null && d.steps !== k?.steps) || (d.sleepMinutes !== null && d.sleepMinutes !== k?.sleepMinutes) ||
      // None is only news on a day that had some, when one was deleted on the watch.
      (d.workouts != null && !same(d.workouts, k?.workouts ?? []));
  });
}
