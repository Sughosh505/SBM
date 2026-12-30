import { describe, expect, it } from 'vitest';
import { badges } from './badges';
import { addDays } from './day';
import { buildHistory, goalsOn, summariseWeek } from './history';
import { exerciseKinds, longTrend, pointFor, weekStars, weekTrend, workoutTotals, type TrendId } from './stats';
import { perfect } from './testing';
import { answerFigure, averageText, changeText, dayNote, targetText, weekNote } from './trendText';
import { DEFAULT_TARGETS as T, type CheckIn, type HealthDay } from './types';

const MON = '2026-12-07';
const TODAY = '2026-12-26'; // A Saturday.
const NOW_MON = '2026-12-21';
const NEW = { ...T, steps: 8_000, protein: 2, exerciseDays: 2 };
const build = (checkIns: CheckIn[], health: HealthDay[] = [], targets = T, firstDay = '2026-10-05') =>
  buildHistory({ checkIns, health, targets, firstDay });
const watch = (day: string, steps: number | null, sleepMinutes: number | null = null): HealthDay => ({ day, steps, sleepMinutes });
const run = (from: string, n: number, change: Partial<CheckIn> = {}) => Array.from({ length: n }, (_, i) => perfect(addDays(from, i), change));

describe('a goal that changed', () => {
  // Monday and Wednesday with the old goals, Friday with the new ones. Today's goals are the new ones.
  const h = build([perfect(MON, { steps: 9_000 }), perfect(addDays(MON, 2), { steps: 9_000 }), perfect(addDays(MON, 4), { steps: 9_000, targets: NEW })], [watch(addDays(MON, 3), 9_000)], NEW);

  it('holds each day to the goal of that day', () => {
    const t = weekTrend(h, 'steps', MON, TODAY);
    expect(t.points.map((p) => p.goal.from)).toEqual([11_400, 11_400, 11_400, 11_400, 7_600, 7_600, 7_600]);
    expect(t.points.map((p) => p.hit)).toEqual([false, false, false, false, true, false, false]);
    expect(t).toMatchObject({ goalChanged: true, hits: 1, of: 3 });
    expect(weekTrend(h, 'sleep', MON, TODAY).goalChanged).toBe(false);
  });
  it('never touches a week gone by, not even its days without a check-in', () => {
    const old = build([perfect(MON)], [watch(addDays(MON, 1), 9_000)], NEW);
    expect(goalsOn(old, addDays(MON, 1), TODAY)).toEqual(T);
    expect(pointFor(old, 'steps', addDays(MON, 1), TODAY).hit).toBe(false);
    expect(goalsOn(old, TODAY, TODAY)).toEqual(NEW);
    expect(goalsOn(old, addDays(TODAY, -1), TODAY)).toEqual(T);
  });
  it('before the first check-in is taken from that one', () => {
    expect(goalsOn(build([perfect(MON)], [], NEW), addDays(MON, -3), TODAY)).toEqual(T);
    expect(goalsOn(build([], [], NEW), MON, TODAY)).toEqual(NEW);
  });
  it('is the one of each week in the 8 week view', () => {
    const t = longTrend(build([...run(MON, 3), ...run(NOW_MON, 3, { targets: NEW })], [], NEW), 'exercise', TODAY, TODAY);
    expect(t.points.slice(-3).map((p) => p.goal.from)).toEqual([4, 4, 2]);
    expect(t.points.slice(-3).map((p) => p.hit)).toEqual([false, false, true]);
    expect(t.goalChanged).toBe(true);
  });
});

describe('what the watch saw without a check-in', () => {
  it('counts for the average and earns no star', () => {
    const t = weekTrend(build([perfect(MON)], [watch(addDays(MON, 1), 20_000)]), 'steps', MON, TODAY);
    expect(t).toMatchObject({ summary: 16_000, known: 2, hits: 1, of: 1 });
    expect(t.points[1]).toMatchObject({ hit: true, logged: false });
  });
  it('leaves out the steps of a day that still goes on, unless there is nothing else', () => {
    const h = build([perfect(addDays(TODAY, -1))], [watch(TODAY, 300, 400)]);
    expect(weekTrend(h, 'steps', TODAY, TODAY)).toMatchObject({ summary: 12_000, known: 1 });
    expect(weekTrend(h, 'sleep', TODAY, TODAY)).toMatchObject({ summary: 440, known: 2 });
    expect(weekTrend(build([], [watch(TODAY, 300)]), 'steps', TODAY, TODAY)).toMatchObject({ summary: 300, known: 1 });
    expect(longTrend(h, 'steps', TODAY, TODAY).points.at(-1)!.value).toBe(12_000);
  });
  it('counts towards the week of walking, as it does on Home', () => {
    const walker = (h: ReturnType<typeof build>) => badges(h, TODAY).find((b) => b.id === 'walker')!;
    const six = run(MON, 6);
    expect(walker(build(six))).toMatchObject({ earned: false, soFar: '85%' });
    expect(walker(build(six, [watch(addDays(MON, 6), 12_000)])).earned).toBe(true);
    // The same day is never counted twice.
    expect(walker(build(six, [watch(MON, 12_000)])).earned).toBe(false);
  });
});

describe('exercise in a week that is not a full one', () => {
  const h = build([...run('2026-12-14', 4), ...run(NOW_MON, 2)]);
  it('is not compared with a whole week', () => {
    expect(weekTrend(h, 'exercise', TODAY, TODAY)).toMatchObject({ summary: 2, before: null });
    expect(weekTrend(h, 'exercise', '2026-12-14', TODAY)).toMatchObject({ summary: 4, before: null });
    expect(weekTrend(h, 'water', TODAY, TODAY).before).toBe(2);
  });
  it('does not pull the 8 week average down', () => {
    expect(longTrend(h, 'exercise', TODAY, TODAY)).toMatchObject({ summary: 4, known: 1, hits: 1, of: 1 });
    const joined = build([...run('2026-12-12', 2), ...run('2026-12-14', 4)], [], T, '2026-12-12');
    expect(longTrend(joined, 'exercise', TODAY, TODAY)).toMatchObject({ summary: 4, known: 1 });
  });
  it('is all there is in the first week', () => {
    expect(longTrend(build(run(NOW_MON, 2)), 'exercise', TODAY, TODAY)).toMatchObject({ summary: 2, known: 1, hits: 0, of: 0 });
  });
});

it('adds up the stars of a week and the kinds of exercise', () => {
  const h = build([perfect(MON), perfect(addDays(MON, 1), { exerciseType: 'cardio', steps: 0 }), perfect(addDays(MON, 2), { exercise: 'missed', exerciseType: null, intensity: null }), perfect(addDays(MON, 7))]);
  expect(weekStars(h, MON)).toBe(10);
  expect(exerciseKinds(h, MON)).toEqual([{ type: 'strength', days: 1 }, { type: 'cardio', days: 1 }]);
});

it('says how far along a badge is, and never rounds up to done', () => {
  const soFar = (cs: CheckIn[]) => Object.fromEntries(badges(build(cs), TODAY).map((b) => [b.id, b.soFar]));
  expect(soFar([])).toMatchObject({ first: '0 of 1', week: '0 of 7', walker: '0%', hundred: '0 of 100' });
  expect(soFar(run(MON, 7, { steps: 11_990 }))).toMatchObject({ week: '7 of 7', month: '7 of 30', walker: '99%', perfect: '4 of 4' });
});

describe('in words', () => {
  const say = (id: TrendId, v: number) => Object.values(averageText(id, v)).filter(Boolean).join(' ');
  it('gives averages as exact as they are worth', () => {
    expect([say('score', 74.6), say('sleep', 425.4), say('steps', 10_480.7), say('protein', 3.4286), say('water', 1), say('hunger', 1.4), say('exercise', 3.25), say('food', 70.5)]).toEqual([
      '75', '7h 5m', '10,481', '3.4 servings', '1 litre', '1-2 hours', '3.3 days', '71 points',
    ]);
  });
  it('gives answers as they were given', () => {
    expect(answerFigure('water', 2.25)).toEqual({ text: '2.25', unit: 'litres' });
    expect(answerFigure('exercise', 3, perfect(MON, { exerciseType: 'both' })).text).toBe('Hybrid');
    expect(answerFigure('exercise', 0, perfect(MON, { exercise: 'rest' })).text).toBe('Rest day');
    expect(answerFigure('exercise', 0, perfect(MON, { exercise: 'missed' })).text).toBe('None');
  });
  it('compares the numbers that are on the screen', () => {
    const t = weekTrend(build([]), 'score', MON, TODAY);
    const text = (id: TrendId, summary: number | null, before: number | null, long = false) => changeText({ ...t, id, summary, before }, long)?.replaceAll('\u00a0', ' ') ?? null;
    expect(text('score', 75.4, 73.6)).toBe('On average 1 point more than the week before');
    expect(text('sleep', 400, 465)).toBe('On average 1h 5m less than the week before');
    expect(text('protein', 3.52, 3.48)).toBe('The same average as the week before');
    expect(text('steps', 9_000, 8_000, true)).toBe('On average 1,000 steps more than the 8 weeks before');
    expect(text('exercise', 4, 3)).toBe('1 day more than the week before');
    expect(text('exercise', 3, 3)).toBe('The same as the week before');
    expect([text('water', null, 2), text('water', 2, null), text('hunger', 1, 3)]).toEqual([null, null, null]);
  });
  it('names the target, and what happened on a day or in a week', () => {
    expect(targetText('sleep', T)).toMatch(/^A star for 7h of sleep or more/);
    expect(targetText('protein', NEW)).toContain('2 to 3.5');
    const h = build([perfect(MON, { steps: 5, water: 1.5, intensity: 'hard' })], [watch(addDays(MON, 1), 9_000), watch(TODAY, 40)]);
    const note = (id: TrendId, day: string, status: 'done' | 'missed' | 'open') => dayNote(id, pointFor(h, id, day, TODAY), status, h.byDay.get(day), h.results.get(day)?.starCount);
    expect(note('steps', MON, 'done')).toBe('Mon 7 Dec, no star');
    expect(note('exercise', MON, 'done')).toBe('Mon 7 Dec, high intensity, star');
    expect(note('water', MON, 'done')).toBe('Mon 7 Dec, close');
    expect(note('score', MON, 'done')).toBe('Mon 7 Dec, 3 of 4 stars');
    expect(note('steps', addDays(MON, 1), 'missed')).toBe('Tue 8 Dec, from the watch');
    expect(note('water', addDays(MON, 1), 'missed')).toBe('Tue 8 Dec, nothing logged');
    expect(note('steps', TODAY, 'open')).toBe('Sat 26 Dec, so far');
    const weeks = longTrend(h, 'steps', MON, TODAY).points;
    expect(weekNote(weeks.at(-1)!)).toBe('7 Dec to 13 Dec, not on target');
    expect(weekNote(weeks[0]!)).toMatch(/nothing logged$/);
  });
});

describe('workouts from the watch', () => {
  const aRun = { kind: 56, minutes: 32 };
  const weights = { kind: 81, minutes: 45 };
  const on = (day: string, ...workouts: (typeof aRun)[]): HealthDay => ({ day, steps: null, sleepMinutes: null, workouts });
  const TUE = addDays(MON, 1);
  const WED = addDays(MON, 2);

  it('count as exercise on a day without a check-in, and earn no star', () => {
    const h = build([perfect(MON)], [on(TUE, aRun)]);
    expect(pointFor(h, 'exercise', TUE, TODAY)).toMatchObject({ value: 1, hit: true, logged: false });
    expect(weekTrend(h, 'exercise', MON, TODAY)).toMatchObject({ summary: 2, known: 2, hits: 1, of: 1 });
    expect(summariseWeek(h, MON, new Date(2026, 11, 26, 20)).exercise.value).toBe(2);
    expect(exerciseKinds(h, MON)).toEqual([{ type: 'strength', days: 1 }, { type: 'cardio', days: 1 }]);
  });
  it('never overrule a check-in', () => {
    const h = build([perfect(MON, { exercise: 'rest', exerciseType: null, intensity: null })], [on(MON, aRun)]);
    expect(pointFor(h, 'exercise', MON, TODAY).value).toBe(0);
    expect(summariseWeek(h, MON, new Date(2026, 11, 26, 20)).exercise.value).toBe(0);
    expect(exerciseKinds(h, MON)).toEqual([]);
  });
  it('are named by their type when a day is read, or as exercise when that is not settled', () => {
    expect(answerFigure('exercise', 1, undefined, [weights]).text).toBe('Strength');
    expect(answerFigure('exercise', 1, undefined, [{ kind: 83, minutes: 40 }]).text).toBe('Exercise');
    expect(answerFigure('exercise', 0, perfect(MON, { exercise: 'missed', exerciseType: null, intensity: null }), [aRun]).text).toBe('None');
  });
  it('that were read and not there leave the day unknown', () => {
    expect(pointFor(build([], [on(TUE)]), 'exercise', TUE, TODAY).value).toBeNull();
  });
  it('add up over the week, or over the weeks up to it', () => {
    const h = build([], [on(addDays(MON, -50), aRun), on(addDays(MON, -49), aRun), on(addDays(MON, -1), weights), on(MON, aRun), on(WED, aRun, weights), on(addDays(MON, 7), aRun)]);
    expect(workoutTotals(h, WED)).toEqual([{ name: 'Run', times: 2, minutes: 64 }, { name: 'Weights', times: 1, minutes: 45 }]);
    expect(workoutTotals(h, WED, 8)).toEqual([{ name: 'Run', times: 3, minutes: 96 }, { name: 'Weights', times: 2, minutes: 90 }]);
  });
});
