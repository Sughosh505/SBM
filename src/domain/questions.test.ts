import { describe, expect, it } from 'vitest';
import { at } from './day';
import { ask, complete, flow, nudge, QUESTIONS, snap, startValue, type AmountQuestion, type Draft } from './questions';
import { DEFAULT_TARGETS as T } from './types';

const amount = (id: AmountQuestion['id']) => QUESTIONS.find((q) => q.id === id) as AmountQuestion;
const full: Draft = {
  sleepMinutes: 455, steps: 9_481, exercise: 'done', exerciseType: 'cardio', intensity: 'light', hunger: 'none',
  protein: 0, fiber: 0, starch: 0, fun: 0, milk: 0, water: 0,
};

describe('the order of questions', () => {
  it('asks twelve after a yes to exercise and ten otherwise', () => {
    expect(flow({ exercise: 'done' })).toHaveLength(12);
    expect(flow({ exercise: 'rest' })).toHaveLength(10);
    expect(flow({})).toHaveLength(10);
    expect(flow({ exercise: 'done' }).slice(2, 5).map((q) => q.id)).toEqual(['exercise', 'exerciseType', 'intensity']);
  });
});

describe('finishing', () => {
  it('accepts zero as an answer but not a missing one', () => {
    expect(complete(full)).toEqual(full);
    const { water: _, ...rest } = full;
    expect(complete(rest)).toBeNull();
    expect(complete({ ...full, intensity: null })).toBeNull();
  });
  it('drops kind and effort when the answer to exercise changed to no', () => {
    expect(complete({ ...full, exercise: 'missed' })).toMatchObject({ exerciseType: null, intensity: null });
  });
});

describe('wording', () => {
  it('names the right night and day, also the next morning', () => {
    const evening = at('2026-12-25', 21);
    const morning = at('2026-12-26', 9);
    expect(ask('sleepMinutes', '2026-12-25', evening)).toBe('How many hours did you sleep last night?');
    expect(ask('sleepMinutes', '2026-12-25', morning)).toBe('How many hours did you sleep on Thursday night?');
    expect(ask('steps', '2026-12-25', evening)).toBe('How many steps did you walk today?');
    expect(ask('steps', '2026-12-25', morning)).toBe('How many steps did you walk yesterday?');
    for (const q of QUESTIONS) expect(ask(q.id, '2026-12-25', morning)).toMatch(/\?$/);
  });
});

describe('sliders', () => {
  it('snap to their steps and stay in range', () => {
    expect(snap(amount('protein'), 3.3)).toBe(3.5);
    expect(snap(amount('water'), 1.9)).toBe(2);
    expect(snap(amount('steps'), 99_999)).toBe(40_000);
    expect(snap(amount('sleepMinutes'), -5)).toBe(0);
  });
  it('move to the next round number from a watch number', () => {
    expect(nudge(amount('steps'), 9_481, 1)).toBe(9_500);
    expect(nudge(amount('steps'), 9_481, -1)).toBe(9_450);
    expect(nudge(amount('steps'), 9_500, 1)).toBe(9_550);
    expect(nudge(amount('steps'), 9_500, -1)).toBe(9_450);
    expect(nudge(amount('protein'), 0, -1)).toBe(0);
    expect(nudge(amount('protein'), 8, 1)).toBe(8);
    expect(nudge(amount('water'), 0.75, 1)).toBe(1);
  });
  it('start from the watch when it has something', () => {
    const watch = { day: '2026-12-25', steps: 9_481, sleepMinutes: 433 };
    expect(startValue(amount('steps'), T, watch)).toBe(9_481);
    expect(startValue(amount('sleepMinutes'), T, watch)).toBe(433);
    expect(startValue(amount('sleepMinutes'), T)).toBe(480);
    expect(startValue(amount('steps'), T)).toBe(0);
    expect(startValue(amount('protein'), T, watch)).toBe(0);
  });
});
