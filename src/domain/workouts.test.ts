import { describe, expect, it } from 'vitest';
import type { Draft } from './questions';
import { isExercise, totalWorkouts, typeOf, withWorkouts, workoutsText } from './workouts';

const run = { kind: 56, minutes: 32 };
const weights = { kind: 81, minutes: 75 };
const yoga = { kind: 83, minutes: 40 };

describe('kinds of workouts', () => {
  it('leave out walking, breathing and what nobody knows', () => {
    expect([79, 33, 1, 999, -1].filter(isExercise)).toEqual([]);
    expect([56, 57, 8, 73, 74, 70, 81, 0].every(isExercise)).toBe(true);
  });
  it('settle the type where they can', () => {
    expect(typeOf([run])).toBe('cardio');
    expect(typeOf([weights])).toBe('strength');
    expect(typeOf([run, weights])).toBe('both');
    expect(typeOf([{ kind: 36, minutes: 20 }])).toBe('both');
    expect(typeOf([yoga])).toBeNull();
    expect(typeOf([yoga, run])).toBe('cardio');
    expect(typeOf([])).toBeNull();
  });
  it('add up by name, the longest first', () => {
    expect(totalWorkouts([run, weights, run, { kind: 73, minutes: 20 }, { kind: 74, minutes: 25 }])).toEqual([
      { name: 'Weights', times: 1, minutes: 75 },
      { name: 'Run', times: 2, minutes: 64 },
      { name: 'Swim', times: 2, minutes: 45 },
    ]);
    expect(totalWorkouts([])).toEqual([]);
  });
  it('are named in plain words', () => {
    expect(workoutsText([run, weights])).toBe('Run\u00a032m, Weights\u00a01h\u00a015m');
  });
});

describe('a check-in that starts from the workouts', () => {
  it('has the exercise and its type, and never how intense it was', () => {
    expect(withWorkouts({}, [run])).toEqual({ exercise: 'done', exerciseType: 'cardio' });
    expect(withWorkouts({ steps: 5 }, [yoga])).toEqual({ steps: 5, exercise: 'done', exerciseType: null });
  });
  it('says nothing without a workout', () => {
    for (const none of [[], null, undefined]) expect(withWorkouts({ steps: 5 }, none)).toEqual({ steps: 5 });
  });
  it('leaves every answer that was given', () => {
    const given: Draft[] = [
      { exercise: 'missed' },
      { exercise: 'rest', exerciseType: null },
      { exercise: 'done', exerciseType: 'strength', intensity: 'hard' },
    ];
    for (const draft of given) expect(withWorkouts(draft, [run])).toEqual(draft);
  });
  it('still fills in the type after a yes by hand, and after a no that became a yes', () => {
    expect(withWorkouts({ exercise: 'done' }, [run]).exerciseType).toBe('cardio');
    expect(withWorkouts({ exercise: 'done', exerciseType: null }, [run]).exerciseType).toBe('cardio');
  });
});
