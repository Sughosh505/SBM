import { addDays, type DayStatus } from './day';
import { dayDate, formatMinutes, formatNumber, HUNGER_LABEL, INTENSITY_LABEL, shortDate, TYPE_LABEL } from './format';
import { onTarget, type GoalId } from './goals';
import { GOOD_SCORE, HUNGER_STEP, type Point, type Trend, type TrendId } from './stats';
import type { CheckIn, Hunger, Targets, Workout } from './types';
import { round1 } from './weight';
import { typeOf } from './workouts';

/** The four that earn stars. */
export const STARRED: ReadonlySet<TrendId> = new Set(['sleep', 'steps', 'exercise', 'food']);

export const TREND_NAME: Record<TrendId, string> = {
  score: 'Day score',
  sleep: 'Sleep',
  steps: 'Steps',
  exercise: 'Exercise',
  food: 'Food points',
  hunger: 'Hunger',
  protein: 'Protein',
  fiber: 'Fiber',
  starch: 'Starch',
  fun: 'Fun foods',
  milk: 'Milk or curd',
  water: 'Water',
};

const hungerAt = (step: number) => (Object.keys(HUNGER_STEP) as Hunger[]).find((k) => HUNGER_STEP[k] === Math.round(step))!;

/** As exact as an average is shown, so two of them always differ by what the screen says. */
function rounded(id: TrendId, value: number): number {
  return id === 'sleep' || id === 'steps' || id === 'score' || id === 'food' || id === 'hunger' ? Math.round(value) : round1(value);
}

function written(id: TrendId, value: number): string {
  if (id === 'hunger') return HUNGER_LABEL[hungerAt(value)];
  return id === 'sleep' ? formatMinutes(value) : formatNumber(value);
}

/** What stands behind the number. */
export function unit(id: TrendId, value: number): string {
  if (id === 'exercise') return value === 1 ? 'day' : 'days';
  if (id === 'food') return value === 1 ? 'point' : 'points';
  if (id === 'water') return value === 1 ? 'litre' : 'litres';
  return ['sleep', 'steps', 'score', 'hunger'].includes(id) ? '' : value === 1 ? 'serving' : 'servings';
}

export interface Figure {
  text: string;
  unit: string;
}

/** An average, such as "7h 5m" or "3.4 servings". */
export function averageText(id: TrendId, value: number): Figure {
  const v = rounded(id, value);
  return { text: written(id, v), unit: unit(id, v) };
}

/** The answer of one day, as it was given, or without one what the watch says. */
export function answerFigure(id: TrendId, value: number, c?: CheckIn, workouts?: readonly Workout[] | null): Figure {
  if (id !== 'exercise') return { text: written(id, value), unit: unit(id, value) };
  if (!c) {
    const type = typeOf(workouts ?? []);
    return { text: type ? TYPE_LABEL[type] : 'Exercise', unit: '' };
  }
  if (c.exercise !== 'done') return { text: c.exercise === 'rest' ? 'Rest day' : 'None', unit: '' };
  return { text: TYPE_LABEL[c.exerciseType!], unit: '' };
}

/** How the average compares, and never whether that is good. Null when there is nothing fair to say. */
export function changeText({ id, summary, before }: Trend, long = false): string | null {
  if (summary === null || before === null || id === 'hunger') return null;
  const by = round1(rounded(id, summary) - rounded(id, before));
  const than = long ? 'the 8 weeks before' : 'the week before';
  // A week of exercise is a count. All the rest is an average, and says so, next to a line about stars.
  const count = id === 'exercise' && !long;
  if (by === 0) return `The same ${count ? '' : 'average '}as ${than}`;
  const size = Math.abs(by);
  const kind = id === 'score' ? unit('food', size) : id === 'steps' ? 'steps' : unit(id, size);
  return `${count ? '' : 'On average '}${[written(id, size), kind].filter(Boolean).join('\u00a0').replaceAll(' ', '\u00a0')} ${by > 0 ? 'more' : 'less'} than ${than}`;
}

const GOAL: Partial<Record<TrendId, GoalId>> = { sleep: 'sleepMinutes', exercise: 'exerciseDays', food: 'foodPoints' };

/** How to read the dashed line, or the two of them. */
export function lineText({ id, points }: Trend, long = false): string {
  if (id === 'exercise' && !long) return 'Any exercise reaches the line.';
  const { from, to } = points.at(-1)!.goal;
  if (from !== null && to !== null) return 'Bars that end between the two lines are on target.';
  return to === null ? 'Bars that reach the line are on target.' : 'Bars that stay at or below the line are on target.';
}

/** One sentence that says what the target is. */
export function targetText(id: TrendId, t: Targets): string {
  if (id === 'score') return `A good day scores ${GOOD_SCORE} or more, out of 100.`;
  if (id === 'hunger') return `On target: 1 to 4\u00a0hours.`;
  const goal = GOAL[id] ?? (id as GoalId);
  return onTarget(goal, t[goal]);
}

const LEVEL = { on: 'on target', close: 'close', off: 'off target' } as const;
const STATUS: Record<DayStatus, string> = {
  done: '',
  open: 'not answered yet',
  missed: 'nothing logged',
  upcoming: 'still to come',
  before: 'before you joined',
};

/** The day a finger is on, and how it went. */
export function dayNote(id: TrendId, p: Point, status: DayStatus, c?: CheckIn, stars = 0): string {
  const how = () => {
    if (p.value === null) return STATUS[status];
    if (!p.logged) return p.partial ? 'so far' : 'from the watch';
    if (p.level) return LEVEL[p.level];
    if (id === 'score') return `${stars} of 4 stars`;
    const star = p.hit ? 'star' : 'no star';
    return id === 'exercise' && c?.intensity ? `${INTENSITY_LABEL[c.intensity].toLowerCase()} intensity, ${star}` : star;
  };
  return `${dayDate(p.day)}, ${how()}`;
}

/** The week a finger is on. */
export function weekNote(p: Point): string {
  const how = p.value === null ? 'nothing logged' : p.hit ? 'on target' : p.partial ? 'not a full week' : 'not on target';
  return `${shortDate(p.day)} to ${shortDate(addDays(p.day, 6))}, ${how}`;
}
