import { describe, expect, it } from 'vitest';
import { perfect } from '@/domain/testing';
import { addUp, emptyMeal } from '@/domain/meals';
import { DEFAULT_TARGETS as T, EATEN, type HealthDay } from '@/domain/types';
import { finish, follows, fromCheckIn, shownValue, type Working } from './draft';

const DAY = '2026-12-25';
const watch: HealthDay = { day: DAY, steps: 9_481, sleepMinutes: 455 };
const steps = { id: 'steps', kind: 'amount', min: 0, max: 40_000, step: 50, unit: 'steps' } as const;
const start: Working = { day: DAY, answers: fromCheckIn(perfect(DAY)).answers, typed: [], at: 'sleepMinutes' };

describe('a check-in being filled in', () => {
  it('follows the watch until a number is set by hand', () => {
    const c = finish({ ...start, answers: { ...start.answers, steps: 9_000 } }, T, { watch })!;
    expect([c.steps, c.stepsSource, c.sleepMinutes, c.sleepSource]).toEqual([9_481, 'watch', 455, 'watch']);
    const typed = finish({ ...start, answers: { ...start.answers, steps: 9_000 }, typed: ['steps'] }, T, { watch })!;
    expect([typed.steps, typed.stepsSource, typed.sleepSource]).toEqual([9_000, 'typed', 'watch']);
  });
  it('is typed when there is no watch', () => {
    const c = finish(start, T)!;
    expect([c.stepsSource, c.sleepSource]).toEqual(['typed', 'typed']);
    expect(finish(start, T, { watch: { day: DAY, steps: 100, sleepMinutes: null } })!.sleepSource).toBe('typed');
  });
  it('is not finished while a question is open', () => {
    const { water: _, ...answers } = start.answers;
    expect(finish({ ...start, answers }, T)).toBeNull();
  });
  it('comes back the way it was saved', () => {
    const c = perfect(DAY, { stepsSource: 'watch', sleepSource: 'typed', fromMeals: [] });
    const w = fromCheckIn(c);
    expect(w.typed).toEqual([...EATEN, 'sleepMinutes']);
    expect(finish(w, T, { watch: { day: DAY, steps: c.steps, sleepMinutes: 1 } })).toEqual(c);
  });
  it('shows the watch first, then the answer, then the start', () => {
    expect(shownValue({ ...start, answers: {} }, steps, T, { watch })).toBe(9_481);
    expect(shownValue({ ...start, answers: { steps: 7_000 }, typed: ['steps'] }, steps, T, { watch })).toBe(7_000);
    expect(shownValue({ ...start, answers: {} }, steps, T, {})).toBe(0);
  });
  it('follows the meals until a number is set by hand, each food on its own', () => {
    const eaten = addUp([{ ...emptyMeal(DAY, 'lunch'), protein: 1.5, starch: 1 }]);
    const c = finish(start, T, { eaten })!;
    expect([c.protein, c.fiber, c.starch, c.fun]).toEqual([1.5, 0, 1, 0]);
    // No water was counted, so the answer to that question stands.
    expect([c.water, c.fromMeals]).toEqual([2, ['protein', 'fiber', 'starch', 'fun', 'milk']]);
    const typed = finish({ ...start, typed: ['protein'] }, T, { eaten })!;
    expect([typed.protein, typed.starch, typed.fromMeals]).toEqual([3.5, 1, ['fiber', 'starch', 'fun', 'milk']]);
    // Opened again, it follows and stays put in the same places.
    expect(finish(fromCheckIn(typed), T, { eaten })).toEqual(typed);
  });
  it('leaves a check-in from before there were meals as it was typed', () => {
    const old = perfect(DAY);
    expect(finish(fromCheckIn(old), T, { eaten: addUp([{ ...emptyMeal(DAY, 'dinner'), protein: 1 }]) })).toMatchObject({ protein: 3.5, fromMeals: [] });
  });
  it('starts at zero for a food that no meal had, and at the sum for the others', () => {
    const eaten = addUp([{ ...emptyMeal(DAY, 'lunch'), protein: 1.5 }]);
    const servings = (id: 'protein' | 'fun') => ({ id, kind: 'amount', min: 0, max: 8, step: 0.5, unit: 'servings' }) as const;
    const empty = { ...start, answers: {} };
    expect([shownValue(empty, servings('protein'), T, { eaten }), shownValue(empty, servings('fun'), T, { eaten })]).toEqual([1.5, 0]);
    expect(follows(empty, 'fun', { eaten })).toBe(true);
    expect(follows(empty, 'fun', {})).toBe(false);
  });
});
