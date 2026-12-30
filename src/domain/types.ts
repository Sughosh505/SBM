import type { Day } from './day';

export type Exercise = 'done' | 'rest' | 'missed';
export type ExerciseType = 'strength' | 'cardio' | 'both';
export type Intensity = 'light' | 'moderate' | 'hard';
/** How long someone felt hungry, from not at all to most of the time. */
export type Hunger = 'none' | 'short' | 'medium' | 'long';
/** Where a number came from. Watch numbers keep following the watch, typed ones stay put. */
export type Source = 'watch' | 'typed';

/** The goals a person is working towards. A copy is stored with every check-in. */
export interface Targets {
  sleepMinutes: number;
  steps: number;
  /** Exercise days in a week. */
  exerciseDays: number;
  /** Food points in a day, out of 100. */
  foodPoints: number;
  protein: number;
  fiber: number;
  starch: number;
  milk: number;
  fun: number;
  /** Litres. */
  water: number;
}

export interface Answers {
  sleepMinutes: number;
  steps: number;
  exercise: Exercise;
  exerciseType: ExerciseType | null;
  intensity: Intensity | null;
  hunger: Hunger;
  protein: number;
  fiber: number;
  starch: number;
  fun: number;
  milk: number;
  water: number;
}

/** The servings that a meal is made of. */
export const SERVINGS = ['protein', 'fiber', 'starch', 'fun', 'milk'] as const;
export type Serving = (typeof SERVINGS)[number];
/** The answers that what was added during the day fills in. */
export const EATEN = [...SERVINGS, 'water'] as const;
export type EatenId = (typeof EATEN)[number];

export type MealId = 'breakfast' | 'lunch' | 'dinner' | 'water' | `extra-${number}`;

/** One meal of a day. Water is counted for the whole day, as if it were a meal of its own. */
export interface Meal extends Record<EatenId, number> {
  day: Day;
  meal: MealId;
  /** Only a meal that the person added has a name of its own. */
  name: string | null;
}

export interface CheckIn extends Answers {
  day: Day;
  sleepSource: Source;
  stepsSource: Source;
  /** The answers that follow the meals. Missing on a check-in from before there were meals. */
  fromMeals?: EatenId[];
  targets: Targets;
}

/** Something that was recorded as exercise on the watch. */
export interface Workout {
  /** Health Connect's own number for it, see workouts.ts. */
  kind: number;
  minutes: number;
}

/** What the watch recorded for a day. */
export interface HealthDay {
  day: Day;
  steps: number | null;
  sleepMinutes: number | null;
  /** In the order they were started. Missing on a phone copy from before workouts were read. */
  workouts?: Workout[] | null;
}

export interface Weight {
  day: Day;
  kg: number;
}

export const DEFAULT_TARGETS: Targets = {
  sleepMinutes: 480,
  steps: 12_000,
  exerciseDays: 4,
  foodPoints: 62,
  protein: 3.5,
  fiber: 3,
  starch: 3.5,
  milk: 1,
  fun: 1,
  water: 2,
};
