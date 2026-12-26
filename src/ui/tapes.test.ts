import { expect, it } from 'vitest';
import { GOAL_LIMITS } from '../domain/goals';
import { TAPES } from './tapes';

it('can stop on both ends of every goal that is set on a tape', () => {
  const tapes = { exerciseDays: TAPES.days, foodPoints: TAPES.points, steps: TAPES.steps, sleepMinutes: TAPES.time, protein: TAPES.servings, water: TAPES.litres };
  for (const [id, tape] of Object.entries(tapes)) {
    const { min, max } = GOAL_LIMITS[id as keyof typeof tapes];
    for (const end of [min, max]) expect(Number.isInteger(end / tape.step), `${id} ${end}`).toBe(true);
  }
});
