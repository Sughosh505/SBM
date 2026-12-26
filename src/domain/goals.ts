import { formatMinutes, formatNumber } from './format';
import { SLEEP_SLACK, STEPS_SHARE } from './score';
import { DEFAULT_TARGETS, type Targets } from './types';

export type GoalId = keyof Targets;

/**
 * How low and how high each goal can be set, and in what steps. The ends are the database's own
 * checks, and a test reads them from the migration.
 */
export const GOAL_LIMITS: Record<GoalId, { min: number; max: number; step: number }> = {
  sleepMinutes: { min: 240, max: 720, step: 15 },
  steps: { min: 1000, max: 40_000, step: 1 },
  exerciseDays: { min: 1, max: 7, step: 1 },
  foodPoints: { min: 10, max: 100, step: 1 },
  protein: { min: 0.5, max: 8, step: 0.5 },
  fiber: { min: 0.5, max: 8, step: 0.5 },
  starch: { min: 0.5, max: 8, step: 0.5 },
  milk: { min: 0, max: 8, step: 0.5 },
  fun: { min: 0, max: 8, step: 0.5 },
  water: { min: 0.5, max: 6, step: 0.25 },
};

/** The ranges of the other things a person can set about themselves. */
export const NAME_MAX = 40;
export const HEIGHT_RANGE = { min: 100, max: 230 } as const;

/** A name as it is stored, or null when there is nothing to store. */
export function cleanName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed && [...trimmed].length <= NAME_MAX ? trimmed : null;
}

/** Any number, moved to the nearest one that can be a goal. */
export function fitGoal(id: GoalId, value: number): number {
  const { min, max, step } = GOAL_LIMITS[id];
  return Math.min(max, Math.max(min, Math.round(value / step) * step));
}

export const isStandard = (t: Targets): boolean =>
  (Object.keys(DEFAULT_TARGETS) as GoalId[]).every((id) => t[id] === DEFAULT_TARGETS[id]);

const many = (n: number, one: string, more: string) => `${formatNumber(n)}\u00a0${n === 1 ? one : more}`;
const servings = (n: number) => many(n, 'serving', 'servings');
const litres = (n: number) => many(n, 'litre', 'litres');
const time = (minutes: number) => formatMinutes(minutes).replaceAll(' ', '\u00a0');

/** A goal in words, such as "8h a night" or "2 litres". */
export function goalText(id: GoalId, value: number): string {
  switch (id) {
    case 'sleepMinutes':
      return `${time(value)} a night`;
    case 'steps':
      return `${formatNumber(value)} a day`;
    case 'exerciseDays':
      return `${many(value, 'day', 'days')} a week`;
    case 'foodPoints':
      return `${many(value, 'point', 'points')} a day`;
    case 'water':
      return litres(value);
    case 'milk':
    case 'fun':
      return `Up to ${servings(value)}`;
    default:
      return servings(value);
  }
}

/** The most a check-in can hold, so a range never promises more than can be answered. */
const ANSWER_MAX = { protein: 8, fiber: 8, starch: 8, milk: 8, fun: 8, water: 8 } as const;

export type RangedGoal = Exclude<GoalId, 'exerciseDays'>;

/** The lowest and highest answer that is on target for this goal, as scoring sees it. */
export function onTargetRange(id: RangedGoal, goal: number): { from: number; to: number } {
  switch (id) {
    case 'sleepMinutes':
      return { from: goal - SLEEP_SLACK, to: Infinity };
    case 'steps':
      return { from: Math.ceil(goal * STEPS_SHARE), to: Infinity };
    case 'foodPoints':
      return { from: goal, to: Infinity };
    case 'protein':
      return { from: goal, to: Math.min(ANSWER_MAX.protein, goal + 1.5) };
    case 'starch':
      return { from: Math.max(0, goal - 0.5), to: goal };
    case 'fiber':
    case 'water':
      return { from: goal, to: ANSWER_MAX[id] };
    case 'milk':
    case 'fun':
      return { from: 0, to: goal };
  }
}

/** One sentence that says what counts as on target for this goal. */
export function onTarget(id: GoalId, goal: number): string {
  if (id === 'exerciseDays') {
    const rest = 7 - goal;
    return rest
      ? `A star for each day you exercise, and for up to ${many(rest, 'rest day', 'rest days')} a week.`
      : 'A star for each day you exercise. A goal of 7\u00a0days leaves no room for a rest day.';
  }
  const { from, to } = onTargetRange(id, goal);
  switch (id) {
    case 'sleepMinutes':
      return `A star for ${time(from)} of sleep or more.`;
    case 'steps':
      return `A star for ${formatNumber(from)}\u00a0steps or more.`;
    case 'foodPoints':
      return `A star for ${many(from, 'point', 'points')} or more, out of 100.`;
    case 'protein':
    case 'starch':
      return `On target: ${from === to ? servings(to) : `${formatNumber(from)} to ${servings(to)}`}.`;
    case 'fiber':
      return `On target: ${servings(from)}${from === to ? '' : ' or more'}.`;
    case 'water':
      return `On target: ${litres(from)}${from === to ? '' : ' or more'}.`;
    case 'milk':
    case 'fun':
      return to ? `On target: ${servings(to)} or less.` : 'On target: none.';
  }
}
