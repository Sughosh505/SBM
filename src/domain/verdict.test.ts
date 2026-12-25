import { describe, expect, it } from 'vitest';
import { QUESTIONS, type AmountQuestion } from './questions';
import { level, scoreDay, type FoodKey } from './score';
import { perfect } from './testing';
import { DEFAULT_TARGETS as T } from './types';
import { glasses, verdict } from './verdict';

describe('verdict', () => {
  it('says how far away a goal is', () => {
    expect(verdict('steps', 9_481, T).text).toBe('2,519 to go for your goal of 12,000');
    expect(verdict('sleepMinutes', 400, T).text).toBe('1h 20m under your goal of 8h');
    expect(verdict('starch', 1, T).text).toBe('Your goal is 3 to 3.5');
    expect(verdict('fun', 1.5, T).text).toBe('Over your goal of 1 or less');
  });
  it('never disagrees with the scoring, for every serving on the ruler', () => {
    const food = QUESTIONS.filter((q): q is AmountQuestion => q.kind === 'amount' && !['sleepMinutes', 'steps'].includes(q.id));
    expect(food).toHaveLength(6);
    for (const q of food) {
      for (let v = q.min; v <= q.max; v += q.step) {
        const scored = level(q.id as FoodKey, perfect('2026-12-25', { [q.id]: v }), T) === 'on';
        expect([q.id, v, verdict(q.id, v, T).hit]).toEqual([q.id, v, scored]);
      }
    }
  });
  it('promises a star for sleep and steps exactly when the day gets one', () => {
    for (const q of QUESTIONS.filter((x): x is AmountQuestion => x.id === 'sleepMinutes' || x.id === 'steps')) {
      for (let v = q.min; v <= q.max; v += q.step) {
        const c = perfect('2026-12-25', { [q.id]: v });
        const star = scoreDay(c, [c]).stars[q.id === 'steps' ? 'steps' : 'sleep'];
        const { hit, text } = verdict(q.id, v, T);
        expect([q.id, v, hit || text.endsWith('Close enough for the star')]).toEqual([q.id, v, star]);
      }
    }
  });
  it('counts water in glasses', () => {
    expect([0, 0.25, 2.25].map(glasses)).toEqual(['0 glasses', '1 glass', '9 glasses']);
  });
});
