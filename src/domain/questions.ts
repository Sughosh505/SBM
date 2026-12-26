import { addDays, toDay, type Day } from './day';
import { formatMinutes, formatNumber, relativeDay, weekdayName } from './format';
import type { Answers, HealthDay, Targets } from './types';

export type QuestionId = keyof Answers;

/** Answered by sliding to a number. */
export interface AmountQuestion {
  id: 'sleepMinutes' | 'steps' | 'protein' | 'fiber' | 'starch' | 'fun' | 'milk' | 'water';
  kind: 'amount';
  min: number;
  max: number;
  step: number;
  unit: 'time' | 'steps' | 'servings' | 'litres';
}

/** Answered by tapping one of a few choices. */
export interface ChoiceQuestion {
  id: 'exercise' | 'exerciseType' | 'intensity' | 'hunger';
  kind: 'choice';
  options: readonly string[];
}

export type Question = AmountQuestion | ChoiceQuestion;

const servings = (id: AmountQuestion['id']): AmountQuestion => ({
  id,
  kind: 'amount',
  min: 0,
  max: 8,
  step: 0.5,
  unit: 'servings',
});

/** Every question of the check-in, in the order it is asked. */
export const QUESTIONS: readonly Question[] = [
  { id: 'sleepMinutes', kind: 'amount', min: 0, max: 840, step: 15, unit: 'time' },
  { id: 'steps', kind: 'amount', min: 0, max: 40_000, step: 50, unit: 'steps' },
  { id: 'exercise', kind: 'choice', options: ['done', 'missed', 'rest'] },
  { id: 'exerciseType', kind: 'choice', options: ['strength', 'cardio', 'both'] },
  { id: 'intensity', kind: 'choice', options: ['light', 'moderate', 'hard'] },
  { id: 'hunger', kind: 'choice', options: ['none', 'short', 'medium', 'long'] },
  servings('protein'),
  servings('fiber'),
  servings('starch'),
  servings('fun'),
  servings('milk'),
  { id: 'water', kind: 'amount', min: 0, max: 8, step: 0.25, unit: 'litres' },
];

/** Answers so far. A question that has not been reached is missing. */
export type Draft = Partial<Answers>;

/** The questions this person will see. Kind and effort only follow a "Yes" to exercise. */
export const flow = (draft: Draft): Question[] =>
  QUESTIONS.filter(
    (q) => (q.id !== 'exerciseType' && q.id !== 'intensity') || draft.exercise === 'done',
  );

/**
 * The words of a question. A check-in can be done the next morning, so "today" and "last night"
 * have to name the right day.
 */
export function ask(id: QuestionId, day: Day, now: Date): string {
  const when = relativeDay(day, now);
  switch (id) {
    case 'sleepMinutes':
      return day === toDay(now)
        ? 'How many hours did you sleep last night?'
        : `How many hours did you sleep on ${weekdayName(addDays(day, -1))} night?`;
    case 'steps':
      return `How many steps did you walk ${when}?`;
    case 'exercise':
      return `Did you exercise ${when}?`;
    case 'exerciseType':
      return 'Which type of exercise?';
    case 'intensity':
      return 'How intense was it?';
    case 'hunger':
      return `For how long did you experience hunger ${when}?`;
    case 'protein':
      return `How many protein servings did you have ${when}?`;
    case 'fiber':
      return `How many fiber servings did you have ${when}?`;
    case 'starch':
      return `How many starch servings did you have ${when}?`;
    case 'fun':
      return `How many fun food servings did you have ${when}?`;
    case 'milk':
      return `How many milk/yogurt servings did you have ${when}?`;
    case 'water':
      return `How much water did you drink ${when}?`;
  }
}

export const formatAmount = (q: AmountQuestion, value: number): string =>
  q.unit === 'time' ? formatMinutes(value) : formatNumber(value);

const clamp = (q: AmountQuestion, value: number) => Math.min(q.max, Math.max(q.min, value));

/** Moves a value to the nearest one the slider can stop on. */
export const snap = (q: AmountQuestion, value: number): number =>
  clamp(q, Math.round(clamp(q, value) / q.step) * q.step);

/** One tap of plus or minus. A watch number such as 9,481 first moves to the next round one. */
export function nudge(q: AmountQuestion, value: number, direction: 1 | -1): number {
  const at = value / q.step;
  const next = direction > 0 ? Math.floor(at + 1e-9) + 1 : Math.ceil(at - 1e-9) - 1;
  return clamp(q, next * q.step);
}

/** Where a slider starts: what the watch says, or the goal for sleep, or nothing. */
export function startValue(q: AmountQuestion, t: Targets, watch?: HealthDay): number {
  if (q.id === 'sleepMinutes') return clamp(q, watch?.sleepMinutes ?? t.sleepMinutes);
  if (q.id === 'steps') return Math.max(q.min, watch?.steps ?? 0);
  return 0;
}

/** The finished answers, or null while something is still unanswered. */
export function complete(draft: Draft): Answers | null {
  if (flow(draft).some((q) => draft[q.id] === undefined || draft[q.id] === null)) return null;
  const done = draft.exercise === 'done';
  return {
    ...(draft as Answers),
    exerciseType: done ? draft.exerciseType! : null,
    intensity: done ? draft.intensity! : null,
  };
}
