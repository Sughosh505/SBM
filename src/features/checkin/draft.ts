import type { Day } from '@/domain/day';
import { complete, startValue, type AmountQuestion, type Draft, type QuestionId } from '@/domain/questions';
import type { CheckIn, HealthDay, Targets } from '@/domain/types';

export type Measured = 'sleepMinutes' | 'steps';

/** A check-in that is being filled in. */
export interface Working {
  day: Day;
  answers: Draft;
  /** Numbers the person set by hand. The others follow the watch. */
  typed: Measured[];
  at: QuestionId;
}

const key = (id: string) => `sbm.draft.${id}`;

/** The half-finished check-in for this day, if there is one. Older ones are thrown away. */
export function loadDraft(id: string, day: Day): Working | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Working | null;
    if (saved?.day === day) return saved;
  } catch {
    // Unreadable is the same as absent.
  }
  localStorage.removeItem(key(id));
  return null;
}
/** Is there one for this day? Only looks. */
export const hasDraft = (id: string, day: Day): boolean => localStorage.getItem(key(id))?.includes(`"day":"${day}"`) ?? false;
export const keepDraft = (id: string, w: Working) => localStorage.setItem(key(id), JSON.stringify(w));
export const dropDraft = (id: string) => localStorage.removeItem(key(id));

export const watchValue = (id: QuestionId, watch?: HealthDay): number | null =>
  id === 'steps' ? (watch?.steps ?? null) : id === 'sleepMinutes' ? (watch?.sleepMinutes ?? null) : null;

const isMeasured = (id: QuestionId): id is Measured => id === 'steps' || id === 'sleepMinutes';

/** Does this number still come from the watch? */
export const followsWatch = (w: Working, id: QuestionId, watch?: HealthDay): boolean =>
  isMeasured(id) && !w.typed.includes(id) && watchValue(id, watch) !== null;

/** What the ruler shows: the watch, else the answer so far, else where the question starts. */
export function shownValue(w: Working, q: AmountQuestion, targets: Targets, watch?: HealthDay): number {
  if (followsWatch(w, q.id, watch)) return startValue(q, targets, watch);
  return w.answers[q.id] ?? startValue(q, targets, undefined);
}

export const fromCheckIn = (c: CheckIn): Working => {
  const { day, sleepSource, stepsSource, targets: _, ...answers } = c;
  const typed: Measured[] = [];
  if (sleepSource === 'typed') typed.push('sleepMinutes');
  if (stepsSource === 'typed') typed.push('steps');
  return { day, answers, typed, at: 'sleepMinutes' };
};

/** The finished check-in, or null while something is unanswered. */
export function finish(w: Working, targets: Targets, watch?: HealthDay): CheckIn | null {
  const answers = complete(w.answers);
  if (!answers) return null;
  const source = (id: Measured) => (followsWatch(w, id, watch) ? 'watch' : 'typed');
  return {
    ...answers,
    sleepMinutes: followsWatch(w, 'sleepMinutes', watch) ? watch!.sleepMinutes! : answers.sleepMinutes,
    steps: followsWatch(w, 'steps', watch) ? watch!.steps! : answers.steps,
    day: w.day,
    sleepSource: source('sleepMinutes'),
    stepsSource: source('steps'),
    targets,
  };
}
