import {
  addDays,
  dayStatus,
  diffDays,
  toDay,
  weekOf,
  weekStart,
  type Day,
  type DayStatus,
} from './day';
import { eatenByDay, withMeals, type Eaten } from './meals';
import { scoreDay, withWatch, type DayResult } from './score';
import type { CheckIn, HealthDay, Meal, Targets } from './types';

/** Everything the screens need about the past, worked out once from the raw rows. */
export interface History {
  /** Oldest first, with the watch and the meals already applied. */
  checkIns: CheckIn[];
  byDay: Map<Day, CheckIn>;
  results: Map<Day, DayResult>;
  health: Map<Day, HealthDay>;
  /** What the meals of a day add up to. */
  eaten: Map<Day, Eaten>;
  /** The day the person joined. Earlier days are never "missed". */
  firstDay: Day;
  /** The goals in force now. */
  targets: Targets;
}

export function buildHistory(input: {
  checkIns: readonly CheckIn[];
  health: readonly HealthDay[];
  meals?: readonly Meal[];
  firstDay: Day;
  targets: Targets;
}): History {
  const health = new Map(input.health.map((h) => [h.day, h]));
  const eaten = eatenByDay(input.meals ?? []);
  const checkIns = input.checkIns
    .map((c) => withMeals(withWatch(c, health.get(c.day)), eaten.get(c.day)))
    .toSorted((a, b) => (a.day < b.day ? -1 : 1));
  // A day is only ever scored together with its own week, so the past does not slow it down as it grows.
  const results = new Map<Day, DayResult>();
  let monday: Day | null = null;
  let week: CheckIn[] = [];
  for (const c of checkIns) {
    const start = weekStart(c.day);
    if (start !== monday) week = [];
    monday = start;
    week.push(c);
    results.set(c.day, scoreDay(c, week));
  }
  return {
    checkIns,
    byDay: new Map(checkIns.map((c) => [c.day, c])),
    results,
    health,
    eaten,
    firstDay: input.firstDay,
    targets: input.targets,
  };
}

/**
 * The goals that count for a day: the copy in its own check-in. Without one, today and later follow the
 * goals in force now, and a day gone by keeps those of the check-in before it, so a new goal never
 * rewrites the past.
 */
export function goalsOn(h: History, day: Day, today: Day): Targets {
  const own = h.byDay.get(day);
  if (own) return own.targets;
  if (day >= today) return h.targets;
  const near = h.checkIns.findLast((c) => c.day < day) ?? h.checkIns.find((c) => c.day > day);
  return near?.targets ?? h.targets;
}

export const totalStars = (h: History): number =>
  [...h.results.values()].reduce((n, r) => n + r.starCount, 0);

/** Was there exercise on this day? The check-in knows, and without one the watch does. */
export function moved(h: History, day: Day): boolean {
  const c = h.byDay.get(day);
  return c ? c.exercise === 'done' : !!h.health.get(day)?.workouts?.length;
}

/** Days in a row with a check-in, ending on `until`, or the day before while that one is open. */
export function streak(h: History, until: Day): number {
  let day = h.byDay.has(until) ? until : addDays(until, -1);
  let n = 0;
  while (h.byDay.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function longestStreak(h: History): number {
  let best = 0;
  let run = 0;
  let last: Day | null = null;
  for (const { day } of h.checkIns) {
    run = last && diffDays(last, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    last = day;
  }
  return best;
}

export interface Effort {
  value: number;
  goal: number;
  reached: boolean;
}

export interface WeekSummary {
  monday: Day;
  days: { day: Day; status: DayStatus; result: DayResult | null }[];
  /** The goals that applied that week. */
  targets: Targets;
  stars: number;
  sleep: Effort;
  steps: Effort;
  exercise: Effort;
  food: Effort;
}

const effort = (value: number, goal: number): Effort => ({ value, goal, reached: value >= goal });
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

export function summariseWeek(h: History, anyDay: Day, now: Date): WeekSummary {
  const days = weekOf(anyDay);
  const monday = days[0]!;
  const done = days.flatMap((d) => h.byDay.get(d) ?? []);
  const results = days.flatMap((d) => h.results.get(d) ?? []);
  // A day without a check-in still counts what the watch saw.
  const watch = days.filter((d) => !h.byDay.has(d)).flatMap((d) => h.health.get(d) ?? []);
  const thisWeek = monday === weekStart(toDay(now));
  const targets = thisWeek ? h.targets : (done.at(-1)?.targets ?? h.targets);
  return {
    monday,
    days: days.map((day) => ({
      day,
      status: dayStatus(day, { now, firstDay: h.firstDay, done: h.byDay.has(day) }),
      result: h.results.get(day) ?? null,
    })),
    targets,
    stars: sum(results.map((r) => r.starCount)),
    sleep: effort(
      sum(done.map((c) => c.sleepMinutes)) + sum(watch.map((w) => w.sleepMinutes ?? 0)),
      targets.sleepMinutes * 7,
    ),
    steps: effort(
      sum(done.map((c) => c.steps)) + sum(watch.map((w) => w.steps ?? 0)),
      targets.steps * 7,
    ),
    exercise: effort(days.filter((d) => moved(h, d)).length, targets.exerciseDays),
    food: effort(sum(results.map((r) => r.food)), targets.foodPoints * 7),
  };
}
