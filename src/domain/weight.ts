import { diffDays, type Day } from './day';
import type { Weight } from './types';

export const WEIGHT_RANGE = { min: 30, max: 200, step: 0.1 } as const;
/** A weigh-in is due this many days after the last one. */
export const WEIGH_EVERY = 7;

export const round1 = (n: number): number => Math.round(n * 10) / 10;

export const latestWeight = (weights: readonly Weight[]): Weight | null =>
  weights.reduce<Weight | null>((a, b) => (!a || b.day > a.day ? b : a), null);

/** Where the road to a goal weight begins: what was given at setup, or else the first weigh-in. */
export const startingWeight = (given: number | null, weights: readonly Weight[]): number | null =>
  given ?? weights.reduce<Weight | null>((a, b) => (!a || b.day < a.day ? b : a), null)?.kg ?? null;

export function weighInDue(weights: readonly Weight[], today: Day): boolean {
  const last = latestWeight(weights);
  return !last || diffDays(last.day, today) >= WEIGH_EVERY;
}

export const bmi = (kg: number, heightCm: number | null): number | null =>
  heightCm ? round1(kg / (heightCm / 100) ** 2) : null;

/** Stops lie this share of the starting weight apart. */
const STOP = 0.05;

/** Every stop on the way to the goal weight, ending with the goal itself. */
export function milestones(start: number, goal: number): number[] {
  const total = Math.abs(goal - start);
  const sign = goal < start ? -1 : 1;
  const stops: number[] = [];
  for (let k = 1; k * start * STOP < total - 1e-9; k++) stops.push(round1(start + sign * k * start * STOP));
  return total ? [...stops, goal] : [];
}

/** How far along the way a weight is, from 0 at the start to 1 at the goal. */
export function roadShare(start: number, kg: number, goal: number): number {
  return goal === start ? 1 : Math.min(1, Math.max(0, (kg - start) / (goal - start)));
}

export interface Milestone {
  /** Where this stretch began: the start, or the milestone before. */
  from: number;
  to: number;
  /** 0 to 1 between the two. */
  progress: number;
  isGoal: boolean;
}

/**
 * The next stop on the way to the goal weight: every 5% of the starting weight, or the goal
 * itself when that is nearer. Works for losing and gaining. Null with no goal, or once it is met.
 */
export function nextMilestone(
  start: number,
  current: number,
  goal: number | null,
): Milestone | null {
  if (goal === null || goal === start) return null;
  const sign = goal < start ? -1 : 1;
  const total = Math.abs(goal - start);
  const done = (current - start) * sign;
  if (done >= total) return null;
  const size = start * STOP;
  const passed = Math.max(0, Math.floor(done / size + 1e-9));
  const isGoal = (passed + 1) * size >= total;
  const reach = isGoal ? total : (passed + 1) * size;
  return {
    from: round1(start + sign * passed * size),
    to: round1(start + sign * reach),
    progress: Math.min(1, Math.max(0, (done - passed * size) / (reach - passed * size))),
    isGoal,
  };
}
