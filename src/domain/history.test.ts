import { describe, expect, it } from 'vitest';
import { badges } from './badges';
import { addDays, at } from './day';
import { someWeeks } from './examples';
import { buildHistory, longestStreak, streak, summariseWeek, totalStars } from './history';
import { scoreDay } from './score';
import { longTrend, pointFor, weekTrend } from './stats';
import { perfect } from './testing';
import { DEFAULT_TARGETS as T, type CheckIn, type HealthDay } from './types';

const MON = '2026-12-21';
/** Some weeks after everything here, so no day is still going on. */
const LATER = '2027-01-20';
const build = (checkIns: CheckIn[], health: HealthDay[] = [], targets = T) =>
  buildHistory({ checkIns, health, targets, firstDay: '2026-11-02' });
const run = (from: string, n: number, change: Partial<CheckIn> = {}) =>
  Array.from({ length: n }, (_, i) => perfect(addDays(from, i), change));

it('scores each day with its own week exactly as with all days there are', () => {
  // More rest days than fit into some of the weeks, so the days before a rest day matter.
  const { checkIns } = someWeeks('2026-12-24', 30);
  const rests = checkIns.map((c, i) => (i % 4 < 2 ? { ...c, exercise: 'rest' as const, exerciseType: null, intensity: null } : c));
  for (const days of [checkIns, rests]) {
    expect([...build(days).results]).toEqual(days.map((c) => [c.day, scoreDay(c, days)]));
  }
  expect(new Set([...build(rests).results.values()].map((r) => r.stars.exercise))).toEqual(new Set([true, false]));
});

describe('streaks and totals', () => {
  it('counts days in a row and does not break while today is still open', () => {
    const h = build([...run(MON, 4), perfect('2026-12-10')]);
    expect(streak(h, '2026-12-24')).toBe(4);
    expect(streak(h, '2026-12-25')).toBe(4);
    expect(streak(h, '2026-12-26')).toBe(0);
    expect(longestStreak(h)).toBe(4);
    expect(totalStars(h)).toBe(20);
  });
  it('is zero with no check-ins', () => {
    const h = build([]);
    expect([streak(h, MON), longestStreak(h), totalStars(h)]).toEqual([0, 0, 0]);
  });
});

describe('the week on Home', () => {
  const now = at('2026-12-26', 20);
  it('adds up effort and compares it with weekly goals', () => {
    const w = summariseWeek(build(run(MON, 5)), MON, now);
    expect(w.sleep).toEqual({ value: 2400, goal: 3360, reached: false });
    expect(w.steps).toEqual({ value: 60_000, goal: 84_000, reached: false });
    expect(w.exercise).toEqual({ value: 5, goal: 4, reached: true });
    expect(w.food).toEqual({ value: 500, goal: 434, reached: true });
    expect(w.stars).toBe(20);
    expect(w.days.map((d) => d.status)).toEqual(['done', 'done', 'done', 'done', 'done', 'open', 'upcoming']);
  });
  it('counts watch numbers from days without a check-in, but no stars', () => {
    const w = summariseWeek(build([perfect(MON)], [{ day: '2026-12-22', steps: 8_000, sleepMinutes: 400 }]), MON, now);
    expect(w.steps.value).toBe(20_000);
    expect(w.sleep.value).toBe(880);
    expect(w.stars).toBe(4);
    expect(w.days[1]!.status).toBe('missed');
  });
  it('shows an old week against the goals of that week, and this week against today\'s goals', () => {
    const old = { ...T, foodPoints: 80, exerciseDays: 5 };
    const h = build([...run('2026-11-02', 7, { targets: old }), perfect(MON, { targets: old })]);
    expect(summariseWeek(h, '2026-11-04', now)).toMatchObject({ targets: old, food: { goal: 560 }, exercise: { goal: 5 } });
    expect(summariseWeek(h, MON, now)).toMatchObject({ targets: T, food: { goal: 434 } });
  });
});

describe('trends', () => {
  it('gives one point a day, with gaps where nothing is known', () => {
    const h = build([perfect(MON, { protein: 2 }), perfect('2026-12-23', { protein: 4 })]);
    const t = weekTrend(h, 'protein', '2026-12-25', LATER);
    expect(t.points.map((p) => p.value)).toEqual([2, null, 4, null, null, null, null]);
    expect(t.points.map((p) => p.level)).toEqual(['off', null, 'on', null, null, null, null]);
    expect(t).toMatchObject({ summary: 3, known: 2, before: null, hits: 1, of: 2 });
    expect(t.points[1]!.goal).toEqual({ from: 3.5, to: 5 });
  });
  it('does not count a close answer as a hit', () => {
    const h = build([perfect(MON, { water: 1.5 }), perfect('2026-12-22', { water: 2 })]);
    const t = weekTrend(h, 'water', MON, LATER);
    expect(t.points.slice(0, 2).map((p) => [p.level, p.hit])).toEqual([['close', false], ['on', true]]);
    expect(t.hits).toBe(1);
  });
  it('compares with the week before', () => {
    const h = build([...run('2026-12-14', 7, { water: 1.5 }), ...run(MON, 3, { water: 2.5 })]);
    expect(weekTrend(h, 'water', MON, LATER)).toMatchObject({ summary: 2.5, before: 1.5, hits: 3 });
  });
  it('counts exercise in days and draws how hard it was', () => {
    const rest = { exercise: 'rest', exerciseType: null, intensity: null } as const;
    const h = build([perfect(MON, { intensity: 'hard' }), perfect('2026-12-22', rest), perfect('2026-12-23', { intensity: 'light' })]);
    const t = weekTrend(h, 'exercise', MON, LATER);
    expect(t.points.slice(0, 4).map((p) => p.value)).toEqual([3, 0, 1, null]);
    expect(t).toMatchObject({ summary: 2, hits: 3 });
  });
  it('knows steps and sleep from the watch without a check-in', () => {
    const h = build([], [{ day: MON, steps: 12_500, sleepMinutes: null }]);
    expect(pointFor(h, 'steps', MON, LATER)).toMatchObject({ value: 12_500, hit: true });
    expect(pointFor(h, 'sleep', MON, LATER)).toMatchObject({ value: null, hit: false });
    expect(pointFor(h, 'water', MON, LATER).value).toBeNull();
  });
  it('averages each of eight weeks, ending with the chosen one', () => {
    const h = build([...run('2026-11-02', 7, { sleepMinutes: 360 }), ...run(MON, 2, { sleepMinutes: 500 })]);
    const t = longTrend(h, 'sleep', MON, LATER);
    expect(t.points.map((p) => p.day)).toEqual([
      '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21',
    ]);
    expect(t.points.map((p) => p.value)).toEqual([360, null, null, null, null, null, null, 500]);
    expect(t).toMatchObject({ summary: 430, hits: 1, of: 2, before: null });
  });
  it('holds a week of exercise to the weekly goal', () => {
    const t = longTrend(build(run(MON, 4)), 'exercise', MON, LATER);
    expect(t.points.at(-1)).toMatchObject({ value: 4, hit: true });
    expect(t.points.at(-1)!.goal).toEqual({ from: 4, to: null });
  });
});

describe('badges', () => {
  const earned = (cs: CheckIn[]) => badges(build(cs), LATER).filter((b) => b.earned).map((b) => b.id);
  it('start locked and open one by one', () => {
    expect(earned([])).toEqual([]);
    expect(earned([perfect(MON, { fun: 8 })])).toEqual(['first', 'perfect']);
    expect(earned(run(MON, 7))).toEqual(['first', 'week', 'perfect', 'plate', 'rested', 'walker']);
    expect(earned(run('2026-11-23', 30))).toEqual(['first', 'week', 'month', 'perfect', 'plate', 'rested', 'walker', 'hundred']);
  });
  it('does not join two weeks into one', () => {
    // Four good nights on each side of a Sunday are not five in one week.
    expect(earned(run('2026-12-17', 8))).not.toContain('walker');
    expect(earned([...run('2026-12-17', 4), ...run(MON, 4)])).not.toContain('rested');
  });
  it('shows how far along a locked one is', () => {
    expect(badges(build(run(MON, 3)), LATER).find((b) => b.id === 'week')!.progress).toBeCloseTo(3 / 7);
  });
});
