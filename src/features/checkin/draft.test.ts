import { describe, expect, it } from 'vitest';
import { perfect } from '@/domain/testing';
import { DEFAULT_TARGETS as T, type HealthDay } from '@/domain/types';
import { finish, fromCheckIn, shownValue, type Working } from './draft';

const DAY = '2026-12-25';
const watch: HealthDay = { day: DAY, steps: 9_481, sleepMinutes: 455 };
const steps = { id: 'steps', kind: 'amount', min: 0, max: 40_000, step: 50, unit: 'steps' } as const;
const start: Working = { day: DAY, answers: fromCheckIn(perfect(DAY)).answers, typed: [], at: 'sleepMinutes' };

describe('a check-in being filled in', () => {
  it('follows the watch until a number is set by hand', () => {
    const c = finish({ ...start, answers: { ...start.answers, steps: 9_000 } }, T, watch)!;
    expect([c.steps, c.stepsSource, c.sleepMinutes, c.sleepSource]).toEqual([9_481, 'watch', 455, 'watch']);
    const typed = finish({ ...start, answers: { ...start.answers, steps: 9_000 }, typed: ['steps'] }, T, watch)!;
    expect([typed.steps, typed.stepsSource, typed.sleepSource]).toEqual([9_000, 'typed', 'watch']);
  });
  it('is typed when there is no watch', () => {
    const c = finish(start, T)!;
    expect([c.stepsSource, c.sleepSource]).toEqual(['typed', 'typed']);
    expect(finish(start, T, { day: DAY, steps: 100, sleepMinutes: null })!.sleepSource).toBe('typed');
  });
  it('is not finished while a question is open', () => {
    const { water: _, ...answers } = start.answers;
    expect(finish({ ...start, answers }, T)).toBeNull();
  });
  it('comes back the way it was saved', () => {
    const c = perfect(DAY, { stepsSource: 'watch', sleepSource: 'typed' });
    const w = fromCheckIn(c);
    expect(w.typed).toEqual(['sleepMinutes']);
    expect(finish(w, T, { day: DAY, steps: c.steps, sleepMinutes: 1 })).toEqual(c);
  });
  it('shows the watch first, then the answer, then the start', () => {
    expect(shownValue({ ...start, answers: {} }, steps, T, watch)).toBe(9_481);
    expect(shownValue({ ...start, answers: { steps: 7_000 }, typed: ['steps'] }, steps, T, watch)).toBe(7_000);
    expect(shownValue({ ...start, answers: {} }, steps, T)).toBe(0);
  });
});
