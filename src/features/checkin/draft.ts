import type { Day } from '@/domain/day';
import { eatenValue, type Eaten } from '@/domain/meals';
import { complete, startValue, type AmountQuestion, type Draft, type QuestionId } from '@/domain/questions';
import { EATEN, type CheckIn, type EatenId, type HealthDay, type Targets } from '@/domain/types';

/** The answers that can be known before they are asked. */
export type Known = 'sleepMinutes' | 'steps' | EatenId;

/** What the watch and the meals say about the day. */
export interface Seen {
  watch?: HealthDay;
  eaten?: Eaten;
}

/** A check-in that is being filled in. */
export interface Working {
  day: Day;
  answers: Draft;
  /** Numbers the person set by hand. The others follow the watch and the meals. */
  typed: Known[];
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

export const isEaten = (id: QuestionId): id is EatenId => (EATEN as readonly QuestionId[]).includes(id);
export const isKnown = (id: QuestionId): id is Known => id === 'steps' || id === 'sleepMinutes' || isEaten(id);

export function seenValue(id: QuestionId, { watch, eaten }: Seen): number | null {
  if (isEaten(id)) return eatenValue(id, eaten);
  return id === 'steps' || id === 'sleepMinutes' ? (watch?.[id] ?? null) : null;
}

/** Does this number still come from the watch or the meals? */
export const follows = (w: Working, id: QuestionId, seen: Seen): boolean =>
  isKnown(id) && !w.typed.includes(id) && seenValue(id, seen) !== null;

/** What the ruler shows: the watch or the meals, else the answer so far, else where the question starts. */
export function shownValue(w: Working, q: AmountQuestion, targets: Targets, seen: Seen): number {
  if (follows(w, q.id, seen)) return isEaten(q.id) ? seenValue(q.id, seen)! : startValue(q, targets, seen.watch);
  return w.answers[q.id] ?? startValue(q, targets, undefined);
}

export const fromCheckIn = (c: CheckIn): Working => {
  const { day, sleepSource, stepsSource, fromMeals, targets: _, ...answers } = c;
  const typed: Known[] = EATEN.filter((id) => !fromMeals?.includes(id));
  if (sleepSource === 'typed') typed.push('sleepMinutes');
  if (stepsSource === 'typed') typed.push('steps');
  return { day, answers, typed, at: 'sleepMinutes' };
};

/** The finished check-in, or null while something is unanswered. */
export function finish(w: Working, targets: Targets, seen: Seen = {}): CheckIn | null {
  const answers = complete(w.answers);
  if (!answers) return null;
  const source = (id: Known) => (follows(w, id, seen) ? 'watch' : 'typed');
  const number = (id: Known) => (follows(w, id, seen) ? seenValue(id, seen)! : answers[id]);
  return {
    ...answers,
    ...(Object.fromEntries((['sleepMinutes', 'steps', ...EATEN] as const).map((id) => [id, number(id)])) as Record<Known, number>),
    day: w.day,
    sleepSource: source('sleepMinutes'),
    stepsSource: source('steps'),
    fromMeals: EATEN.filter((id) => follows(w, id, seen)),
    targets,
  };
}
