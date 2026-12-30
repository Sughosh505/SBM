import type { Day } from '@/domain/day';
import type { CheckIn, HealthDay, Meal, Targets, Weight } from '@/domain/types';
import type { ProfilePatch, Snapshot } from './rows';

/** Something the person did that has to reach the database. */
export type Change =
  | { kind: 'checkin'; checkIn: CheckIn }
  | { kind: 'weight'; weight: Weight }
  | { kind: 'meal'; meal: Meal }
  | { kind: 'health'; days: HealthDay[] }
  | { kind: 'targets'; targets: Targets }
  | { kind: 'profile'; patch: ProfilePatch };

/** Two changes with the same key are about the same thing. */
export const keyOf = (c: Change): string => {
  if (c.kind === 'checkin') return `checkin:${c.checkIn.day}`;
  if (c.kind === 'meal') return `meal:${c.meal.day}:${c.meal.meal}`;
  return c.kind === 'weight' ? `weight:${c.weight.day}` : c.kind;
};

const put = <T extends { day: Day }>(rows: T[], ...added: T[]): T[] => {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  for (const r of added) byDay.set(r.day, r);
  return [...byDay.values()].toSorted((a, b) => (a.day < b.day ? -1 : 1));
};

/** Keeps what is already known when the watch sends only half of a day. */
const mergeHealth = (known: HealthDay | undefined, h: HealthDay): HealthDay => ({
  day: h.day,
  steps: h.steps ?? known?.steps ?? null,
  sleepMinutes: h.sleepMinutes ?? known?.sleepMinutes ?? null,
  workouts: h.workouts ?? known?.workouts,
});

/** Joins a new change with one that is still waiting. */
export function combine(waiting: Change | undefined, next: Change): Change {
  if (waiting?.kind === 'profile' && next.kind === 'profile') {
    return { kind: 'profile', patch: { ...waiting.patch, ...next.patch } };
  }
  if (waiting?.kind === 'health' && next.kind === 'health') {
    const known = new Map(waiting.days.map((d) => [d.day, d]));
    return { kind: 'health', days: put(waiting.days, ...next.days.map((h) => mergeHealth(known.get(h.day), h))) };
  }
  return next;
}

/** What the screens show once this change is in. */
export function apply(s: Snapshot, c: Change): Snapshot {
  switch (c.kind) {
    case 'checkin':
      return { ...s, checkIns: put(s.checkIns, c.checkIn) };
    case 'weight':
      return { ...s, weights: put(s.weights, c.weight) };
    case 'meal': {
      const { day, meal } = c.meal;
      return { ...s, meals: [...s.meals.filter((m) => m.day !== day || m.meal !== meal), c.meal] };
    }
    case 'health': {
      const known = new Map(s.health.map((h) => [h.day, h]));
      return { ...s, health: put(s.health, ...c.days.map((h) => mergeHealth(known.get(h.day), h))) };
    }
    case 'targets':
      return { ...s, targets: c.targets };
    case 'profile':
      return { ...s, profile: { ...s.profile, ...c.patch } };
  }
}
