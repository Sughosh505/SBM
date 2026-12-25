import { addDays, weekOf, weekStart, type Day } from './day';
import type { History } from './history';
import { level, SLEEP_SLACK, STEPS_SHARE, type FoodKey, type Level } from './score';
import type { Hunger, Intensity, Targets } from './types';

/** Everything with its own trend: the two overall scores, then each check-in question. */
export const TRENDS = [
  'score',
  'sleep',
  'steps',
  'exercise',
  'food',
  'hunger',
  'protein',
  'fiber',
  'starch',
  'fun',
  'milk',
  'water',
] as const;
export type TrendId = (typeof TRENDS)[number];

/** Choices drawn on a scale. */
export const HUNGER_STEP: Record<Hunger, number> = { none: 0, short: 1, medium: 2, long: 3 };
export const INTENSITY_STEP: Record<Intensity, number> = { light: 1, moderate: 2, hard: 3 };

export interface Point {
  /** The day, or the Monday of the week in the 8 week view. */
  day: Day;
  value: number | null;
  /** Did it earn its star, or land on target? */
  hit: boolean;
  level: Level | null;
}

/** The goal as a range. An open end is null. */
export interface Goal {
  from: number | null;
  to: number | null;
}

export interface Trend {
  id: TrendId;
  points: Point[];
  goal: Goal;
  /** The average, or for exercise the number of days. Null when nothing is known. */
  summary: number | null;
  /** Compared with the stretch before. Null when either is unknown. */
  change: number | null;
  hits: number;
}

const FOOD = new Set<TrendId>(['hunger', 'protein', 'fiber', 'starch', 'fun', 'milk', 'water']);

export function goalRange(t: Targets, id: TrendId): Goal {
  switch (id) {
    case 'score':
      return { from: 80, to: null };
    case 'sleep':
      return { from: t.sleepMinutes - SLEEP_SLACK, to: null };
    case 'steps':
      return { from: t.steps * STEPS_SHARE, to: null };
    case 'exercise':
      return { from: 1, to: null };
    case 'food':
      return { from: t.foodPoints, to: null };
    case 'hunger':
      return { from: 1, to: 2 };
    case 'protein':
      return { from: t.protein, to: t.protein + 1.5 };
    case 'starch':
      return { from: t.starch - 0.5, to: t.starch };
    case 'fiber':
      return { from: t.fiber, to: null };
    case 'water':
      return { from: t.water, to: null };
    case 'fun':
      return { from: null, to: t.fun };
    case 'milk':
      return { from: null, to: t.milk };
  }
}

const within = (value: number, goal: Goal) =>
  (goal.from === null || value >= goal.from) && (goal.to === null || value <= goal.to);

export function pointFor(h: History, id: TrendId, day: Day): Point {
  const c = h.byDay.get(day);
  const r = h.results.get(day);
  if (!c || !r) {
    // Steps and sleep are known from the watch even without a check-in.
    const watch = h.health.get(day);
    const value = (id === 'steps' ? watch?.steps : id === 'sleep' ? watch?.sleepMinutes : null) ?? null;
    return { day, value, hit: value !== null && within(value, goalRange(h.targets, id)), level: null };
  }
  const values: Record<TrendId, number> = {
    score: r.score,
    sleep: c.sleepMinutes,
    steps: c.steps,
    exercise: c.exercise === 'done' ? INTENSITY_STEP[c.intensity ?? 'moderate'] : 0,
    food: r.food,
    hunger: HUNGER_STEP[c.hunger],
    protein: c.protein,
    fiber: c.fiber,
    starch: c.starch,
    fun: c.fun,
    milk: c.milk,
    water: c.water,
  };
  if (FOOD.has(id)) {
    const l = level(id as FoodKey, c, c.targets);
    return { day, value: values[id], hit: l === 'on', level: l };
  }
  const hit = id === 'score' ? r.score >= 80 : r.stars[id as 'sleep' | 'steps' | 'exercise' | 'food'];
  return { day, value: values[id], hit, level: null };
}

const mean = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);
const known = (points: Point[]) => points.flatMap((p) => (p.value === null ? [] : [p.value]));
const difference = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b);

/** Exercise is counted in days a week, everything else is averaged. */
function summarise(id: TrendId, points: Point[]): number | null {
  const values = known(points);
  if (id !== 'exercise' || !values.length) return mean(values);
  return values.filter((v) => v > 0).length;
}

/** One week, day by day, compared with the week before. */
export function weekTrend(h: History, id: TrendId, anyDay: Day): Trend {
  const week = (monday: Day) => weekOf(monday).map((d) => pointFor(h, id, d));
  const points = week(anyDay);
  const summary = summarise(id, points);
  return {
    id,
    points,
    goal: goalRange(h.targets, id),
    summary,
    change: difference(summary, summarise(id, week(addDays(weekStart(anyDay), -7)))),
    hits: points.filter((p) => p.hit).length,
  };
}

/** Week by week for the eight weeks ending with this one, compared with the eight before. */
export function longTrend(h: History, id: TrendId, anyDay: Day, weeks = 8): Trend {
  const goal: Goal =
    id === 'exercise' ? { from: h.targets.exerciseDays, to: null } : goalRange(h.targets, id);
  const stretch = (end: Day): Point[] =>
    Array.from({ length: weeks }, (_, i) => {
      const day = addDays(end, (i - weeks + 1) * 7);
      const value = summarise(id, weekOf(day).map((d) => pointFor(h, id, d)));
      return { day, value, hit: value !== null && within(value, goal), level: null };
    });
  const last = weekStart(anyDay);
  const points = stretch(last);
  const summary = mean(known(points));
  return {
    id,
    points,
    goal,
    summary,
    change: difference(summary, mean(known(stretch(addDays(last, -7 * weeks))))),
    hits: points.filter((p) => p.hit).length,
  };
}
