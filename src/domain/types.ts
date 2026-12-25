import type { Day } from './day';

export type Exercise = 'done' | 'rest' | 'missed';
export type ExerciseType = 'strength' | 'cardio' | 'both';
export type Intensity = 'light' | 'moderate' | 'hard';
/** How long someone felt hungry: not at all, 1 to 2 hours, 3 to 4 hours, most of the day. */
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

export interface CheckIn extends Answers {
  day: Day;
  sleepSource: Source;
  stepsSource: Source;
  targets: Targets;
}

/** What the watch recorded for a day. */
export interface HealthDay {
  day: Day;
  steps: number | null;
  sleepMinutes: number | null;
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
