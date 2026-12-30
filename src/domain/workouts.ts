import { formatMinutes } from './format';
import type { Draft } from './questions';
import type { ExerciseType, Workout } from './types';

type Kind = [name: string, type?: ExerciseType];

/**
 * Every kind of workout in Health Connect that counts as exercise, by Health Connect's own number, and the
 * answer to "Which type of exercise?" where the kind settles it. Walking and guided breathing are missing on
 * purpose: a walk is already in the steps, and breathing is no exercise.
 */
const KINDS: Record<number, Kind> = {
  0: ['Workout'],
  2: ['Badminton', 'cardio'],
  4: ['Baseball', 'cardio'],
  5: ['Basketball', 'cardio'],
  8: ['Bike ride', 'cardio'],
  9: ['Exercise bike', 'cardio'],
  10: ['Boot camp', 'both'],
  11: ['Boxing', 'cardio'],
  13: ['Bodyweight training', 'strength'],
  14: ['Cricket', 'cardio'],
  16: ['Dancing', 'cardio'],
  25: ['Elliptical', 'cardio'],
  26: ['Exercise class'],
  27: ['Fencing', 'cardio'],
  28: ['American football', 'cardio'],
  29: ['Australian football', 'cardio'],
  31: ['Frisbee', 'cardio'],
  32: ['Golf'],
  34: ['Gymnastics'],
  35: ['Handball', 'cardio'],
  36: ['Interval training', 'both'],
  37: ['Hike', 'cardio'],
  38: ['Ice hockey', 'cardio'],
  39: ['Ice skating', 'cardio'],
  44: ['Martial arts', 'cardio'],
  46: ['Paddling', 'cardio'],
  47: ['Paragliding'],
  48: ['Pilates'],
  50: ['Racquetball', 'cardio'],
  51: ['Climbing'],
  52: ['Roller hockey', 'cardio'],
  53: ['Rowing', 'cardio'],
  54: ['Rowing machine', 'cardio'],
  55: ['Rugby', 'cardio'],
  56: ['Run', 'cardio'],
  57: ['Treadmill run', 'cardio'],
  58: ['Sailing'],
  59: ['Diving'],
  60: ['Skating', 'cardio'],
  61: ['Skiing', 'cardio'],
  62: ['Snowboarding', 'cardio'],
  63: ['Snowshoeing', 'cardio'],
  64: ['Football', 'cardio'],
  65: ['Softball', 'cardio'],
  66: ['Squash', 'cardio'],
  68: ['Stair climbing', 'cardio'],
  69: ['Stair machine', 'cardio'],
  70: ['Strength training', 'strength'],
  71: ['Stretching'],
  72: ['Surfing', 'cardio'],
  73: ['Swim', 'cardio'],
  74: ['Swim', 'cardio'],
  75: ['Table tennis', 'cardio'],
  76: ['Tennis', 'cardio'],
  78: ['Volleyball', 'cardio'],
  80: ['Water polo', 'cardio'],
  81: ['Weights', 'strength'],
  82: ['Wheelchair', 'cardio'],
  83: ['Yoga'],
};

export const isExercise = (kind: number): boolean => Object.hasOwn(KINDS, kind);

/** What the workouts of a day say about its type, or null when none of them settles it. */
export function typeOf(workouts: readonly Workout[]): ExerciseType | null {
  const types = new Set(workouts.flatMap((w) => KINDS[w.kind]?.[1] ?? []));
  if (types.size > 1) return 'both';
  return [...types][0] ?? null;
}

const nameOf = (w: Workout): string => KINDS[w.kind]?.[0] ?? 'Workout';

/** Such as "Run 32m, Weights 45m". A name never parts from its time. */
export const workoutsText = (workouts: readonly Workout[]): string => workouts.map((w) => `${nameOf(w)} ${formatMinutes(w.minutes)}`.replaceAll(' ', '\u00a0')).join(', ');

export interface WorkoutTotal {
  name: string;
  times: number;
  minutes: number;
}

/** What some workouts add up to under each name, the longest first. */
export function totalWorkouts(workouts: readonly Workout[]): WorkoutTotal[] {
  const totals = new Map<string, WorkoutTotal>();
  for (const w of workouts) {
    const name = nameOf(w);
    const { times, minutes } = totals.get(name) ?? { times: 0, minutes: 0 };
    totals.set(name, { name, times: times + 1, minutes: minutes + w.minutes });
  }
  return [...totals.values()].toSorted((a, b) => b.minutes - a.minutes);
}

/**
 * The answers so far, with what the workouts say in the places that are still open. No workout says nothing:
 * the watch may not have been worn. How intense it was is always asked.
 */
export function withWorkouts(draft: Draft, workouts: readonly Workout[] | null | undefined): Draft {
  if (!workouts?.length) return draft;
  const exercise = draft.exercise ?? 'done';
  if (exercise !== 'done') return draft;
  return { ...draft, exercise, exerciseType: draft.exerciseType ?? typeOf(workouts) };
}
