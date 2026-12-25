import type { Day } from './day';
import { DEFAULT_TARGETS, type CheckIn } from './types';

/** A day that hits every goal. Tests change only the answer they are about. */
export const perfect = (day: Day, change: Partial<CheckIn> = {}): CheckIn => ({
  day,
  sleepMinutes: 480,
  steps: 12_000,
  exercise: 'done',
  exerciseType: 'strength',
  intensity: 'moderate',
  hunger: 'short',
  protein: 3.5,
  fiber: 3,
  starch: 3.5,
  fun: 1,
  milk: 1,
  water: 2,
  sleepSource: 'typed',
  stepsSource: 'typed',
  targets: DEFAULT_TARGETS,
  ...change,
});
