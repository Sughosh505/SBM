import { openDay, toDay, type Day } from './day';
import { formatNumber } from './format';
import { EATEN, SERVINGS, type CheckIn, type EatenId, type Meal, type MealId, type Serving } from './types';

/** The meals that every day has. */
export const MAIN_MEALS = ['breakfast', 'lunch', 'dinner'] as const;
/** The most meals of their own that a person can add to a day, as in the database. */
export const MOST_EXTRAS = 12;
/** The most of anything that a meal or a day can hold, as in the check-in. */
export const MOST = 8;
export const SERVING_STEP = 0.5;
/** A glass, in litres. */
export const GLASS = 0.25;

const MAIN_NAME = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', water: 'Water' };
export const mealName = (m: Pick<Meal, 'meal' | 'name'>): string => m.name ?? MAIN_NAME[m.meal as keyof typeof MAIN_NAME] ?? 'Snack';

export const emptyMeal = (day: Day, meal: MealId, name: string | null = null): Meal => ({
  day,
  meal,
  name,
  protein: 0,
  fiber: 0,
  starch: 0,
  fun: 0,
  milk: 0,
  water: 0,
});

/** Nothing is ever deleted, so a meal that was taken away is one without servings. */
export const isEmpty = (m: Meal): boolean => EATEN.every((id) => m[id] === 0);

const extraNumber = (id: MealId): number => (id.startsWith('extra-') ? Number(id.slice(6)) : 0);

/** The meals someone added to a day themselves, in the order they were added. */
export const extras = (meals: readonly Meal[]): Meal[] =>
  meals.filter((m) => extraNumber(m.meal) > 0 && !isEmpty(m)).toSorted((a, b) => extraNumber(a.meal) - extraNumber(b.meal));

/** Where the next added meal goes. After the last one, or into a gap once there is no room behind it. */
export function nextExtra(meals: readonly Meal[]): MealId | null {
  const used = extras(meals).map((m) => extraNumber(m.meal));
  const next = (used.at(-1) ?? 0) + 1;
  const free = next <= MOST_EXTRAS ? next : Array.from({ length: MOST_EXTRAS }, (_, i) => i + 1).find((n) => !used.includes(n));
  return free === undefined ? null : `extra-${free}`;
}

/** What a day adds up to. */
export interface Eaten extends Record<EatenId, number> {
  /** Was any food added, and any water? Until then a zero only means that nobody has said anything. */
  food: boolean;
  drink: boolean;
}

export function addUp(meals: readonly Meal[]): Eaten {
  const sum = (id: EatenId) => Math.min(MOST, meals.reduce((n, m) => n + m[id], 0));
  const total = Object.fromEntries(EATEN.map((id) => [id, sum(id)])) as Record<EatenId, number>;
  return { ...total, food: SERVINGS.some((id) => total[id] > 0), drink: total.water > 0 };
}

export function eatenByDay(meals: readonly Meal[]): Map<Day, Eaten> {
  const days = new Map<Day, Meal[]>();
  for (const m of meals) {
    const same = days.get(m.day);
    if (same) same.push(m);
    else days.set(m.day, [m]);
  }
  return new Map([...days].map(([day, all]) => [day, addUp(all)]));
}

/** What the meals answer to a question, or null while they say nothing about it. */
export const eatenValue = (id: EatenId, eaten?: Eaten): number | null =>
  eaten && (id === 'water' ? eaten.drink : eaten.food) ? eaten[id] : null;

/**
 * An answer that came from the meals follows them, so a dinner added after the check-in still counts.
 * One that was set by hand is left alone.
 */
export function withMeals(c: CheckIn, eaten?: Eaten): CheckIn {
  if (!eaten || !c.fromMeals?.length) return c;
  return { ...c, ...Object.fromEntries(c.fromMeals.map((id) => [id, eaten[id]])) };
}

/** The answers of a saved check-in that say something else than the meals. The ones that follow never do. */
export const apart = (c: CheckIn, eaten?: Eaten): EatenId[] =>
  EATEN.filter((id) => {
    const value = eatenValue(id, eaten);
    return value !== null && value !== c[id];
  });

/** The days that meals can be added to: today, and yesterday while its check-in is open. */
export function mealDays(now: Date, firstDay: Day): Day[] {
  const today = toDay(now);
  const open = openDay(now);
  return open < today && open >= firstDay ? [open, today] : [today];
}

export const SERVING_NAME: Record<Serving, string> = {
  protein: 'Protein',
  fiber: 'Fiber',
  starch: 'Starch',
  fun: 'Fun foods',
  milk: 'Milk or curd',
};

/** "1.5 protein, 1 fun food" */
export const mealText = (m: Meal): string =>
  SERVINGS.filter((id) => m[id] > 0)
    .map((id) => `${formatNumber(m[id])} ${id === 'fun' ? 'fun food' : SERVING_NAME[id].toLowerCase()}`)
    .join(', ');
