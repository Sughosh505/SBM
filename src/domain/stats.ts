import { addDays, weekOf, weekStart, type Day } from './day';
import { goalsOn, moved, type History } from './history';
import { level, SLEEP_SLACK, STEPS_SHARE, type FoodKey, type Level } from './score';
import type { ExerciseType, Hunger, Intensity, Targets } from './types';
import { totalWorkouts, typeOf, type WorkoutTotal } from './workouts';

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

/** The watch does not say how intense a workout was, so its bar only just reaches the line. */
const UNKNOWN_INTENSITY = INTENSITY_STEP.light;

export interface Point {
  /** The day, or the Monday of the week in the 8 week view. */
  day: Day;
  value: number | null;
  /** Did it earn its star, or land on target? */
  hit: boolean;
  level: Level | null;
  /** The goal of that very day or week, which today's goal never changes. */
  goal: Goal;
  /** Has a check-in behind it. Only those can earn stars. */
  logged: boolean;
  /** Not the whole of it: steps while the day goes on, or exercise days of a week that is not a full one. */
  partial: boolean;
}

/** The goal as a range. An open end is null. */
export interface Goal {
  from: number | null;
  to: number | null;
}

export interface Trend {
  id: TrendId;
  points: Point[];
  /** The goals of the whole week, or of the last week in the 8 week view. */
  targets: Targets;
  /** Was a goal changed somewhere along the way? */
  goalChanged: boolean;
  /** The average, or for exercise the number of days. Null when nothing is known. */
  summary: number | null;
  /** How many days or weeks the average is made of. */
  known: number;
  /** The same for the stretch before. Null when unknown, or not fair to compare with. */
  before: number | null;
  /** Check-ins, or weeks, that reached the goal, and out of how many. */
  hits: number;
  of: number;
}

/** A day score from here on counts as a good day. */
export const GOOD_SCORE = 80;

const FOOD = new Set<TrendId>(['hunger', 'protein', 'fiber', 'starch', 'fun', 'milk', 'water']);

export function goalRange(t: Targets, id: TrendId): Goal {
  switch (id) {
    case 'score':
      return { from: GOOD_SCORE, to: null };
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

export function pointFor(h: History, id: TrendId, day: Day, today: Day): Point {
  const c = h.byDay.get(day);
  const r = h.results.get(day);
  const goal = goalRange(goalsOn(h, day, today), id);
  if (!c || !r) {
    // Steps, sleep and workouts are known from the watch even without a check-in.
    const watch = h.health.get(day);
    const seen = { steps: watch?.steps, sleep: watch?.sleepMinutes, exercise: moved(h, day) ? UNKNOWN_INTENSITY : null };
    const value = seen[id as keyof typeof seen] ?? null;
    return { day, value, hit: value !== null && within(value, goal), level: null, goal, logged: false, partial: id === 'steps' && day >= today };
  }
  const known = { day, goal, logged: true, partial: false };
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
    return { ...known, value: values[id], hit: l === 'on', level: l };
  }
  const hit = id === 'score' ? r.score >= GOOD_SCORE : r.stars[id as 'sleep' | 'steps' | 'exercise' | 'food'];
  return { ...known, value: values[id], hit, level: null };
}

const mean = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);

/** The values an average is made of. A day or week that is not whole only counts when there is no other. */
function counted(points: Point[]): number[] {
  const known = points.filter((p) => p.value !== null);
  const whole = known.filter((p) => !p.partial);
  return (whole.length ? whole : known).map((p) => p.value!);
}

/** Exercise is counted in days a week, everything else is averaged. */
function summarise(id: TrendId, points: Point[]): number | null {
  const values = counted(points);
  if (id !== 'exercise' || !values.length) return mean(values);
  return values.filter((v) => v > 0).length;
}

const same = (a: Goal, b: Goal) => a.from === b.from && a.to === b.to;
const changed = (points: Point[]) => points.some((p) => !same(p.goal, points[0]!.goal));

/** One week, day by day, compared with the week before. */
export function weekTrend(h: History, id: TrendId, anyDay: Day, today: Day): Trend {
  const week = (day: Day) => weekOf(day).map((d) => pointFor(h, id, d, today));
  const points = week(anyDay);
  const sunday = points[6]!.day;
  const logged = points.filter((p) => p.logged);
  // Two days of exercise by Wednesday are not fewer than four in a whole week.
  const fair = id !== 'exercise' || sunday < today;
  return {
    id,
    points,
    targets: goalsOn(h, sunday, today),
    goalChanged: changed(points),
    summary: summarise(id, points),
    known: counted(points).length,
    before: fair ? summarise(id, week(addDays(sunday, -7))) : null,
    hits: logged.filter((p) => p.hit).length,
    of: logged.length,
  };
}

/** Week by week for the eight weeks ending with this one, compared with the eight before. */
export function longTrend(h: History, id: TrendId, anyDay: Day, today: Day, weeks = 8): Trend {
  const goalOf = (sunday: Day): Goal => {
    const t = goalsOn(h, sunday, today);
    return id === 'exercise' ? { from: t.exerciseDays, to: null } : goalRange(t, id);
  };
  const stretch = (end: Day): Point[] =>
    Array.from({ length: weeks }, (_, i) => {
      const day = addDays(end, (i - weeks + 1) * 7);
      const sunday = addDays(day, 6);
      const days = weekOf(day).map((d) => pointFor(h, id, d, today));
      const value = summarise(id, days);
      const goal = goalOf(sunday);
      return {
        day,
        value,
        hit: value !== null && within(value, goal),
        level: null,
        goal,
        logged: days.some((p) => p.logged),
        partial: id === 'exercise' && (sunday >= today || day < h.firstDay),
      };
    });
  const last = weekStart(anyDay);
  const points = stretch(last);
  const judged = points.filter((p) => p.value !== null && (p.hit || !p.partial));
  return {
    id,
    points,
    targets: goalsOn(h, addDays(last, 6), today),
    goalChanged: changed(points),
    summary: mean(counted(points)),
    known: counted(points).length,
    before: mean(counted(stretch(addDays(last, -7 * weeks)))),
    hits: judged.filter((p) => p.hit).length,
    of: judged.length,
  };
}

/** All stars of the week, over all four pillars. */
export const weekStars = (h: History, anyDay: Day): number =>
  weekOf(anyDay).reduce((n, d) => n + (h.results.get(d)?.starCount ?? 0), 0);

/** What kind of exercise it was, in the order it is asked, without the kinds that did not happen. */
export function exerciseKinds(h: History, anyDay: Day): { type: ExerciseType; days: number }[] {
  const done = weekOf(anyDay).map((d) => (h.byDay.has(d) ? h.byDay.get(d)!.exerciseType : typeOf(h.health.get(d)?.workouts ?? [])));
  return (['strength', 'cardio', 'both'] as const)
    .map((type) => ({ type, days: done.filter((t) => t === type).length }))
    .filter((k) => k.days > 0);
}

/** What the watch recorded in this week, or in the weeks up to it. */
export const workoutTotals = (h: History, anyDay: Day, weeks = 1): WorkoutTotal[] =>
  totalWorkouts(Array.from({ length: weeks * 7 }, (_, i) => addDays(weekStart(anyDay), 6 - i)).flatMap((d) => h.health.get(d)?.workouts ?? []));
