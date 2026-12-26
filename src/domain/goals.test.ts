import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanName, fitGoal, GOAL_LIMITS, goalText, HEIGHT_RANGE, isStandard, NAME_MAX, onTarget, onTargetRange, type GoalId, type RangedGoal } from './goals';
import { level, restIsPlanned, scoreDay, type FoodKey } from './score';
import { perfect } from './testing';
import { DEFAULT_TARGETS as T } from './types';
import { WEIGHT_RANGE } from './weight';

const sql = readFileSync(new URL('../../supabase/migrations/20261226000001_tables.sql', import.meta.url), 'utf8');
const ends = (found: string) => found.match(/between (\S+) and ([\d.]+)/)!.slice(1).map(Number);
const table = (name: string) => sql.slice(sql.indexOf(`create table public.${name} `), sql.indexOf(');', sql.indexOf(`create table public.${name} `)));
const inTable = (name: string, column: string) => ends(table(name).match(new RegExp(`check \\(${column} between \\S+ and [\\d.]+\\)`))![0]);

const COLUMN: Record<GoalId, string> = {
  sleepMinutes: 'sleep_minutes', steps: 'steps', exerciseDays: 'exercise_days', foodPoints: 'food_points', protein: 'protein',
  fiber: 'fiber', starch: 'starch', milk: 'milk', fun: 'fun', water: 'water',
};
const IDS = Object.keys(GOAL_LIMITS) as GoalId[];
/** Every value a goal can have, or a spread of them for steps. */
const values = (id: GoalId) => {
  const { min, max, step } = GOAL_LIMITS[id];
  const each = id === 'steps' ? 37 : step;
  return [...Array.from({ length: Math.floor((max - min) / each) + 1 }, (_, i) => min + i * each), max];
};

describe('limits', () => {
  it.each(IDS)('%s stays inside what the database accepts', (id) => {
    expect([GOAL_LIMITS[id].min, GOAL_LIMITS[id].max]).toEqual(inTable('targets', COLUMN[id]));
  });

  it('matches the database for height, weight and name', () => {
    expect([HEIGHT_RANGE.min, HEIGHT_RANGE.max]).toEqual(inTable('profiles', 'height_cm'));
    expect([WEIGHT_RANGE.min, WEIGHT_RANGE.max]).toEqual(inTable('profiles', 'goal_weight_kg'));
    expect(table('profiles')).toContain(`between 1 and ${NAME_MAX}`);
  });

  it('holds any number to the nearest goal', () => {
    expect(fitGoal('protein', 3.3)).toBe(3.5);
    expect(fitGoal('water', 2.1)).toBe(2);
    expect(fitGoal('steps', 12_345)).toBe(12_345);
    expect(fitGoal('steps', 3)).toBe(1000);
    expect(fitGoal('sleepMinutes', 9999)).toBe(720);
  });

  it('takes a name of 1 to 40 characters that is not blank', () => {
    expect(cleanName('  Asha ')).toBe('Asha');
    expect(cleanName('   ')).toBeNull();
    expect(cleanName('a'.repeat(40))).toHaveLength(40);
    expect(cleanName('a'.repeat(41))).toBeNull();
  });

  it('knows the standard goals', () => {
    expect(isStandard({ ...T })).toBe(true);
    expect(isStandard({ ...T, water: 2.25 })).toBe(false);
  });
});

const FOOD: FoodKey[] = ['protein', 'fiber', 'starch', 'fun', 'milk', 'water'];
const DAY = '2026-12-23';

describe('what the sentence promises is what scoring does', () => {
  it.each(FOOD)('%s: on target inside the range and nowhere else', (key) => {
    const id = key as Exclude<FoodKey, 'hunger'>;
    const { step } = GOAL_LIMITS[id];
    const top = id === 'water' ? 6 : 8;
    for (const goal of values(id)) {
      const { from, to } = onTargetRange(id, goal);
      for (let answer = 0; answer <= top; answer += step) {
        const on = level(id, perfect(DAY, { [id]: answer }), { ...T, [id]: goal }) === 'on';
        expect(on, `${id} goal ${goal}, answer ${answer}`).toBe(answer >= from && answer <= to);
      }
    }
  });

  it.each(['sleepMinutes', 'steps'] as const)('%s: the star starts exactly where it says', (id) => {
    const star = id === 'steps' ? 'steps' : 'sleep';
    for (const goal of values(id)) {
      const { from } = onTargetRange(id, goal);
      const day = (n: number) => scoreDay(perfect(DAY, { [id]: n, targets: { ...T, [id]: goal } }), []);
      expect(day(from).stars[star], `${goal}`).toBe(true);
      expect(day(from - 1).stars[star], `${goal}`).toBe(false);
    }
  });

  it('food points: the star starts at the goal', () => {
    for (const goal of values('foodPoints')) {
      expect(onTargetRange('foodPoints', goal).from).toBe(goal);
    }
    // 80 points: everything on target except protein, which earns nothing.
    const c = (foodPoints: number) => perfect(DAY, { protein: 0, targets: { ...T, foodPoints } });
    expect(scoreDay(c(80), []).stars.food).toBe(true);
    expect(scoreDay(c(81), []).stars.food).toBe(false);
  });

  it('exercise: as many rest days keep their star as the week has room for', () => {
    for (const goal of values('exerciseDays')) {
      const rests = Array.from({ length: 7 }, (_, i) =>
        perfect(`2026-12-${21 + i}`, { exercise: 'rest', exerciseType: null, intensity: null, targets: { ...T, exerciseDays: goal } }),
      );
      expect(rests.filter((c) => restIsPlanned(c, rests))).toHaveLength(7 - goal);
    }
  });
});

describe('words', () => {
  const plain = (s: string) => s.replaceAll('\u00a0', ' ');
  it.each<[GoalId, number, string, string]>([
    ['sleepMinutes', 480, '8h a night', 'A star for 7h of sleep or more.'],
    ['sleepMinutes', 450, '7h 30m a night', 'A star for 6h 30m of sleep or more.'],
    ['steps', 12_000, '12,000 a day', 'A star for 11,400 steps or more.'],
    ['exerciseDays', 4, '4 days a week', 'A star for each day you exercise, and for up to 3 rest days a week.'],
    ['exerciseDays', 6, '6 days a week', 'A star for each day you exercise, and for up to 1 rest day a week.'],
    ['exerciseDays', 7, '7 days a week', 'A star for each day you exercise. A goal of 7 days leaves no room for a rest day.'],
    ['foodPoints', 62, '62 points a day', 'A star for 62 points or more, out of 100.'],
    ['protein', 3.5, '3.5 servings', 'On target: 3.5 to 5 servings.'],
    ['protein', 8, '8 servings', 'On target: 8 servings.'],
    ['fiber', 3, '3 servings', 'On target: 3 servings or more.'],
    ['starch', 3.5, '3.5 servings', 'On target: 3 to 3.5 servings.'],
    ['starch', 0.5, '0.5 servings', 'On target: 0 to 0.5 servings.'],
    ['fun', 1, 'Up to 1 serving', 'On target: 1 serving or less.'],
    ['milk', 0, 'Up to 0 servings', 'On target: none.'],
    ['water', 2, '2 litres', 'On target: 2 litres or more.'],
    ['water', 1, '1 litre', 'On target: 1 litre or more.'],
  ])('%s of %d', (id, goal, value, sentence) => {
    expect(plain(goalText(id, goal))).toBe(value);
    expect(plain(onTarget(id, goal))).toBe(sentence);
  });

  it('has a sentence for every goal at both ends', () => {
    for (const id of IDS) for (const v of [GOAL_LIMITS[id].min, GOAL_LIMITS[id].max]) expect(onTarget(id as RangedGoal, v)).toMatch(/\.$/);
  });
});
