import type { Day } from '@/domain/day';
import { readReminders, type ReminderSettings } from '@/domain/reminders';
import type { CheckIn, HealthDay, Meal, Targets, Weight } from '@/domain/types';

export interface Profile {
  id: string;
  name: string;
  heightCm: number | null;
  startWeightKg: number | null;
  goalWeightKg: number | null;
  firstDay: Day;
  reminders: ReminderSettings;
  /** Has finished the first setup. */
  ready: boolean;
}

/** Everything about one person, as the app holds it. */
export interface Snapshot {
  profile: Profile;
  targets: Targets;
  checkIns: CheckIn[];
  health: HealthDay[];
  weights: Weight[];
  meals: Meal[];
}

type Row = Record<string, unknown>;

export const toProfile = (r: Row): Profile => ({
  id: r.id as string,
  name: r.display_name as string,
  heightCm: r.height_cm as number | null,
  startWeightKg: r.start_weight_kg as number | null,
  goalWeightKg: r.goal_weight_kg as number | null,
  firstDay: r.first_day as Day,
  reminders: readReminders(r.reminders),
  ready: r.onboarded_at !== null,
});

export type ProfilePatch = Partial<Omit<Profile, 'id' | 'firstDay'>>;

export function fromProfile(p: ProfilePatch, now: Date): Row {
  const row: Row = {};
  if (p.name !== undefined) row.display_name = p.name;
  if (p.heightCm !== undefined) row.height_cm = p.heightCm;
  if (p.startWeightKg !== undefined) row.start_weight_kg = p.startWeightKg;
  if (p.goalWeightKg !== undefined) row.goal_weight_kg = p.goalWeightKg;
  if (p.reminders !== undefined) row.reminders = p.reminders;
  if (p.ready) row.onboarded_at = now.toISOString();
  return row;
}

const TARGET_COLUMNS: Record<keyof Targets, string> = {
  sleepMinutes: 'sleep_minutes',
  steps: 'steps',
  exerciseDays: 'exercise_days',
  foodPoints: 'food_points',
  protein: 'protein',
  fiber: 'fiber',
  starch: 'starch',
  milk: 'milk',
  fun: 'fun',
  water: 'water',
};

export const toTargets = (r: Row): Targets =>
  Object.fromEntries(Object.entries(TARGET_COLUMNS).map(([k, c]) => [k, r[c]])) as unknown as Targets;

export const fromTargets = (t: Targets): Row =>
  Object.fromEntries(Object.entries(TARGET_COLUMNS).map(([k, c]) => [c, t[k as keyof Targets]]));

export const toCheckIn = (r: Row): CheckIn => ({
  day: r.day as Day,
  sleepMinutes: r.sleep_minutes as number,
  steps: r.steps as number,
  sleepSource: r.sleep_source as CheckIn['sleepSource'],
  stepsSource: r.steps_source as CheckIn['stepsSource'],
  exercise: r.exercise as CheckIn['exercise'],
  exerciseType: r.exercise_type as CheckIn['exerciseType'],
  intensity: r.intensity as CheckIn['intensity'],
  hunger: r.hunger as CheckIn['hunger'],
  protein: r.protein as number,
  fiber: r.fiber as number,
  starch: r.starch as number,
  fun: r.fun as number,
  milk: r.milk as number,
  water: r.water as number,
  targets: r.targets as Targets,
  fromMeals: (r.from_meals ?? []) as CheckIn['fromMeals'],
});

export const fromCheckIn = (c: CheckIn): Row => ({
  day: c.day,
  sleep_minutes: Math.round(c.sleepMinutes),
  steps: Math.round(c.steps),
  sleep_source: c.sleepSource,
  steps_source: c.stepsSource,
  exercise: c.exercise,
  exercise_type: c.exerciseType,
  intensity: c.intensity,
  hunger: c.hunger,
  protein: c.protein,
  fiber: c.fiber,
  starch: c.starch,
  fun: c.fun,
  milk: c.milk,
  water: c.water,
  targets: c.targets,
  from_meals: c.fromMeals ?? [],
});

export const toHealth = (r: Row): HealthDay => ({
  day: r.day as Day,
  steps: r.steps as number | null,
  sleepMinutes: r.sleep_minutes as number | null,
  workouts: (r.workouts ?? null) as HealthDay['workouts'],
});

export const fromHealth = (h: HealthDay): Row => ({
  day: h.day,
  steps: h.steps,
  sleep_minutes: h.sleepMinutes,
  workouts: h.workouts ?? null,
});

export const toWeight = (r: Row): Weight => ({ day: r.day as Day, kg: r.kg as number });
export const fromWeight = (w: Weight): Row => ({ day: w.day, kg: w.kg });

/** The columns of a meal are called what the app calls them. */
export const toMeal = ({ day, meal, name, protein, fiber, starch, fun, milk, water }: Row): Meal =>
  ({ day, meal, name, protein, fiber, starch, fun, milk, water }) as Meal;
export const fromMeal = (m: Meal): Row => ({ ...m });
