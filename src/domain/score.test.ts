import { describe, expect, it } from 'vitest';
import { addDays } from './day';
import { foodPoints, level, maxPoints, FOOD_KEYS, scoreDay, shares, withWatch, type FoodKey, type Level } from './score';
import { perfect } from './testing';
import { DEFAULT_TARGETS as T, type CheckIn } from './types';

const DAY = '2026-12-23';

/** The table in SPEC.md section 4, written out as answers on each side of every line. */
const TABLE: [FoodKey, unknown, Level][] = [
  ['hunger', 'none', 'close'], ['hunger', 'short', 'on'], ['hunger', 'medium', 'on'], ['hunger', 'long', 'off'],
  ['protein', 2, 'off'], ['protein', 2.5, 'close'], ['protein', 3, 'close'], ['protein', 3.5, 'on'],
  ['protein', 5, 'on'], ['protein', 5.5, 'close'], ['protein', 8, 'close'],
  ['fiber', 1.5, 'off'], ['fiber', 2, 'close'], ['fiber', 2.5, 'close'], ['fiber', 3, 'on'], ['fiber', 8, 'on'],
  ['starch', 1.5, 'off'], ['starch', 2, 'close'], ['starch', 2.5, 'close'], ['starch', 3, 'on'], ['starch', 3.5, 'on'],
  ['starch', 4, 'close'], ['starch', 4.5, 'close'], ['starch', 5, 'off'],
  ['fun', 0, 'on'], ['fun', 1, 'on'], ['fun', 1.5, 'close'], ['fun', 2, 'off'],
  ['milk', 0, 'on'], ['milk', 1, 'on'], ['milk', 1.5, 'close'], ['milk', 2, 'off'],
  ['water', 1.25, 'off'], ['water', 1.5, 'close'], ['water', 1.75, 'close'], ['water', 2, 'on'], ['water', 6, 'on'],
];

describe('food levels', () => {
  it.each(TABLE)('%s of %s is %s', (key, answer, expected) => {
    expect(level(key, perfect(DAY, { [key]: answer } as Partial<CheckIn>), T)).toBe(expected);
  });

  it('follows the goals of the person, not the defaults', () => {
    const t = { ...T, protein: 5, water: 3 };
    expect(level('protein', perfect(DAY, { protein: 3.5 }), t)).toBe('off');
    expect(level('water', perfect(DAY, { water: 2.5 }), t)).toBe('close');
  });
});

describe('food points', () => {
  it('add up to 100 on a perfect day and 60 when everything is close', () => {
    expect(FOOD_KEYS.reduce((n, k) => n + maxPoints(k), 0)).toBe(100);
    expect(foodPoints(perfect(DAY), T)).toBe(100);
    const close = perfect(DAY, { protein: 3, fiber: 2.5, starch: 4, hunger: 'none', fun: 1.5, milk: 1.5, water: 1.5 });
    expect(foodPoints(close, T)).toBe(60);
  });

  it('are 0 when everything is off', () => {
    const off = perfect(DAY, { protein: 0, fiber: 0, starch: 8, hunger: 'long', fun: 8, milk: 8, water: 0 });
    expect(foodPoints(off, T)).toBe(0);
  });
});

describe('stars and day score', () => {
  const score = (change: Partial<CheckIn>) => scoreDay(perfect(DAY, change), [perfect(DAY, change)]);

  it('gives four stars and 100 for a perfect day', () => {
    expect(score({})).toMatchObject({ starCount: 4, score: 100, food: 100 });
  });

  it('forgives an hour of sleep and 5% of steps, and no more', () => {
    expect(score({ sleepMinutes: 420 }).stars.sleep).toBe(true);
    expect(score({ sleepMinutes: 419 }).stars.sleep).toBe(false);
    expect(score({ steps: 11_400 }).stars.steps).toBe(true);
    expect(score({ steps: 11_399 }).stars.steps).toBe(false);
  });

  it('needs the food goal for the food star', () => {
    // 100 less protein, then less fiber: 80 and 60 against a goal of 62.
    expect(score({ protein: 0 })).toMatchObject({ food: 80, stars: { food: true } });
    expect(score({ protein: 0, fiber: 0 })).toMatchObject({ food: 60, stars: { food: false } });
  });

  it('averages the four parts, never above 100', () => {
    expect(score({ sleepMinutes: 240 }).score).toBe(88); // (0.5 + 1 + 1 + 1) / 4
    expect(score({ sleepMinutes: 840, steps: 40_000 }).score).toBe(100);
    expect(score({ exercise: 'missed', exerciseType: null, intensity: null }).score).toBe(75);
  });

  it('counts a rest day only while the week has room for it', () => {
    // A goal of 4 exercise days leaves room for 3 rest days, Monday to Sunday.
    const rest = (day: string) => perfect(day, { exercise: 'rest', exerciseType: null, intensity: null });
    const week = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map(rest);
    expect(week.map((c) => scoreDay(c, week).stars.exercise)).toEqual([true, true, true, false]);
    // A new week starts fresh.
    const next = [...week, rest('2026-12-28')];
    expect(scoreDay(next[4]!, next).stars.exercise).toBe(true);
    // Order of the rows does not matter.
    expect(scoreDay(week[3]!, week.toReversed()).stars.exercise).toBe(false);
  });
});

describe('watch numbers', () => {
  const health = { day: DAY, steps: 13_250, sleepMinutes: 455 };
  it('keep following the watch after an evening check-in', () => {
    const c = perfect(DAY, { steps: 9_000, sleepMinutes: 480, stepsSource: 'watch', sleepSource: 'watch' });
    expect(withWatch(c, health)).toMatchObject({ steps: 13_250, sleepMinutes: 455 });
  });
  it('never lower the steps already counted', () => {
    const c = perfect(DAY, { steps: 14_000, stepsSource: 'watch' });
    expect(withWatch(c, health).steps).toBe(14_000);
  });
  it('leave typed answers and unknown numbers alone', () => {
    const typed = perfect(DAY, { steps: 9_000, sleepMinutes: 300 });
    expect(withWatch(typed, health)).toMatchObject({ steps: 9_000, sleepMinutes: 300 });
    const watch = perfect(DAY, { steps: 9_000, stepsSource: 'watch', sleepSource: 'watch' });
    expect(withWatch(watch, { day: DAY, steps: null, sleepMinutes: null })).toMatchObject({ steps: 9_000, sleepMinutes: 480 });
    expect(withWatch(watch)).toBe(watch);
    expect(addDays(DAY, 0)).toBe(DAY);
  });
});

describe('shares', () => {
  it('fill up at the goal and stop there', () => {
    const c = perfect('2026-12-25', { sleepMinutes: 240, steps: 30_000, exercise: 'missed' });
    const r = scoreDay(c, [c]);
    expect(shares(c, r)).toEqual({ sleep: 0.5, steps: 1, exercise: 0, food: 1 });
  });
});
