import { weekStart, type Day } from './day';
import type { Answers, CheckIn, HealthDay, Hunger, Targets } from './types';

/** How an answer about food compares with its goal. */
export type Level = 'on' | 'close' | 'off';

export const FOOD_KEYS = ['protein', 'fiber', 'starch', 'hunger', 'fun', 'milk', 'water'] as const;
export type FoodKey = (typeof FOOD_KEYS)[number];

const FULL: Record<FoodKey, number> = {
  protein: 20,
  fiber: 20,
  starch: 15,
  hunger: 15,
  fun: 10,
  milk: 10,
  water: 10,
};
const SHARE: Record<Level, number> = { on: 1, close: 0.6, off: 0 };
const HUNGER: Record<Hunger, Level> = { none: 'close', short: 'on', medium: 'on', long: 'off' };

const band = (on: boolean, close: boolean): Level => (on ? 'on' : close ? 'close' : 'off');

export function level(key: FoodKey, a: Answers, t: Targets): Level {
  switch (key) {
    case 'hunger':
      return HUNGER[a.hunger];
    case 'protein':
      return band(
        a.protein >= t.protein && a.protein <= t.protein + 1.5,
        a.protein >= t.protein - 1,
      );
    case 'starch':
      return band(
        a.starch >= t.starch - 0.5 && a.starch <= t.starch,
        a.starch >= t.starch - 1.5 && a.starch <= t.starch + 1,
      );
    case 'fiber':
      return band(a.fiber >= t.fiber, a.fiber >= t.fiber - 1);
    case 'water':
      return band(a.water >= t.water, a.water >= t.water - 0.5);
    case 'fun':
    case 'milk':
      return band(a[key] <= t[key], a[key] <= t[key] + 0.5);
  }
}

export const points = (key: FoodKey, l: Level): number => FULL[key] * SHARE[l];
export const maxPoints = (key: FoodKey): number => FULL[key];

/** Food points for a day, out of 100. */
export const foodPoints = (a: Answers, t: Targets): number =>
  FOOD_KEYS.reduce((sum, key) => sum + points(key, level(key, a, t)), 0);

/**
 * A number that came from the watch follows the watch, so steps walked after an evening check-in
 * still count. A typed number is left alone.
 */
export function withWatch(c: CheckIn, h?: HealthDay): CheckIn {
  if (!h) return c;
  return {
    ...c,
    steps: c.stepsSource === 'watch' && h.steps !== null ? Math.max(c.steps, h.steps) : c.steps,
    sleepMinutes:
      c.sleepSource === 'watch' && h.sleepMinutes !== null ? h.sleepMinutes : c.sleepMinutes,
  };
}

/** Is this rest day one the week has room for? A goal of 4 days leaves room for 3. */
export function restIsPlanned(c: CheckIn, all: readonly CheckIn[]): boolean {
  const monday = weekStart(c.day);
  const rests = all.filter((o) => o.exercise === 'rest' && o.day >= monday && o.day <= c.day);
  return rests.length <= 7 - c.targets.exerciseDays;
}

export const STAR_KEYS = ['sleep', 'steps', 'exercise', 'food'] as const;
export type StarKey = (typeof STAR_KEYS)[number];

export interface DayResult {
  day: Day;
  stars: Record<StarKey, boolean>;
  /** 0 to 4. */
  starCount: number;
  food: number;
  levels: Record<FoodKey, Level>;
  /** 0 to 100. */
  score: number;
}

/** The star comes a little before the goal, so nobody loses it over 50 steps. */
export const SLEEP_SLACK = 60;
export const STEPS_SHARE = 0.95;

const share = (value: number, goal: number) => (goal > 0 ? Math.min(1, value / goal) : 1);

export function scoreDay(c: CheckIn, all: readonly CheckIn[]): DayResult {
  const t = c.targets;
  const food = foodPoints(c, t);
  const exercised = c.exercise === 'done' || (c.exercise === 'rest' && restIsPlanned(c, all));
  const stars: Record<StarKey, boolean> = {
    sleep: c.sleepMinutes >= t.sleepMinutes - SLEEP_SLACK,
    steps: c.steps >= t.steps * STEPS_SHARE,
    exercise: exercised,
    food: food >= t.foodPoints,
  };
  const parts = [
    share(c.sleepMinutes, t.sleepMinutes),
    share(c.steps, t.steps),
    exercised ? 1 : 0,
    food / 100,
  ];
  return {
    day: c.day,
    stars,
    starCount: STAR_KEYS.filter((k) => stars[k]).length,
    food,
    levels: Object.fromEntries(FOOD_KEYS.map((k) => [k, level(k, c, t)])) as Record<FoodKey, Level>,
    score: Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100),
  };
}

/** How full each pillar is against its own goal, from 0 to 1. */
export function shares(c: CheckIn, r: DayResult): Record<StarKey, number> {
  return {
    sleep: share(c.sleepMinutes, c.targets.sleepMinutes),
    steps: share(c.steps, c.targets.steps),
    exercise: r.stars.exercise ? 1 : 0,
    food: share(r.food, c.targets.foodPoints),
  };
}
