import { describe, expect, it } from 'vitest';
import { at } from './day';
import { buildHistory } from './history';
import { addUp, apart, eatenByDay, eatenValue, emptyMeal, extras, isEmpty, mealDays, mealName, mealText, MOST_EXTRAS, nextExtra, withMeals } from './meals';
import { perfect } from './testing';
import { DEFAULT_TARGETS, type Meal, type MealId } from './types';

const DAY = '2026-12-25';
const meal = (id: MealId, change: Partial<Meal> = {}): Meal => ({ ...emptyMeal(DAY, id), ...change });
const breakfast = meal('breakfast', { protein: 1, starch: 1, milk: 0.5 });
const lunch = meal('lunch', { protein: 1.5, fiber: 0.5, starch: 1 });
const water = meal('water', { water: 0.75 });

describe('a day of meals', () => {
  it('adds up on its own', () => {
    expect(addUp([breakfast, lunch, water])).toEqual({ protein: 2.5, fiber: 0.5, starch: 2, fun: 0, milk: 0.5, water: 0.75, food: true, drink: true });
  });
  it('never holds more than the check-in can', () => {
    expect(addUp([meal('lunch', { starch: 5 }), meal('dinner', { starch: 5 })]).starch).toBe(8);
  });
  it('keeps days apart', () => {
    const days = eatenByDay([breakfast, { ...lunch, day: '2026-12-24' }]);
    expect([days.get(DAY)!.protein, days.get('2026-12-24')!.protein, days.get('2026-12-23')]).toEqual([1, 1.5, undefined]);
  });
  it('says nothing about food while only water was added, and the other way round', () => {
    expect(eatenValue('fun', addUp([water]))).toBeNull();
    expect(eatenValue('water', addUp([breakfast]))).toBeNull();
    expect(eatenValue('fun', addUp([breakfast]))).toBe(0);
    expect(eatenValue('protein', undefined)).toBeNull();
    // Taken away again: as if it had never been there.
    expect(eatenValue('protein', addUp([meal('lunch')]))).toBeNull();
  });
});

describe('meals of your own', () => {
  const snack = (n: number, change: Partial<Meal> = { fun: 1 }) => meal(`extra-${n}`, { name: 'Snack', ...change });
  it('come in the order they were added, without the ones taken away', () => {
    expect(extras([snack(10), lunch, snack(2), snack(3, {}), water]).map((m) => m.meal)).toEqual(['extra-2', 'extra-10']);
  });
  it('go behind the last one, and into a gap when the day is full', () => {
    expect(nextExtra([lunch])).toBe('extra-1');
    expect(nextExtra([snack(1), snack(4)])).toBe('extra-5');
    expect(nextExtra([snack(1), snack(MOST_EXTRAS)])).toBe('extra-2');
    expect(nextExtra(Array.from({ length: MOST_EXTRAS }, (_, i) => snack(i + 1)))).toBeNull();
  });
  it('have a name, and say what is in them', () => {
    expect([mealName(snack(1, { name: 'Tea' })), mealName(meal('extra-1')), mealName(lunch)]).toEqual(['Tea', 'Snack', 'Lunch']);
    expect(mealText(lunch)).toBe('1.5 protein, 0.5 fiber, 1 starch');
    expect(mealText(snack(1, { fun: 0.5, milk: 1 }))).toBe('0.5 fun food, 1 milk or curd');
    expect([isEmpty(meal('dinner')), isEmpty(water)]).toEqual([true, false]);
  });
});

describe('a check-in that is saved already', () => {
  const eaten = addUp([breakfast, lunch, water]);
  const saved = perfect(DAY, { protein: 1, fiber: 3, water: 0.5, fromMeals: ['protein', 'water'] });
  it('follows the meals, but not where a number was set by hand', () => {
    expect(withMeals(saved, eaten)).toMatchObject({ protein: 2.5, water: 0.75, fiber: 3, starch: 3.5 });
  });
  it('goes back to nothing when the meals are taken away', () => {
    expect(withMeals(saved, addUp([meal('lunch')])).protein).toBe(0);
  });
  it('is left alone without meals, or when it is from before there were any', () => {
    expect(withMeals(saved)).toBe(saved);
    const old = perfect(DAY);
    expect(withMeals(old, eaten)).toBe(old);
  });
  it('names the answers that were set to something else', () => {
    expect(apart(withMeals(saved, eaten), eaten)).toEqual(['fiber', 'starch', 'fun', 'milk']);
    expect(apart(perfect(DAY, { protein: 2.5, water: 0.75, fiber: 0.5, starch: 2, fun: 0, milk: 0.5 }), eaten)).toEqual([]);
    expect(apart(perfect(DAY), addUp([water]))).toEqual(['water']);
  });
  it('is scored with what the meals say now', () => {
    const early = perfect(DAY, { protein: 1, fiber: 0, starch: 0, water: 0, fun: 0, milk: 0, fromMeals: ['protein', 'fiber', 'starch', 'fun', 'milk', 'water'] });
    const history = (meals: Meal[]) => buildHistory({ checkIns: [early], health: [], meals, targets: DEFAULT_TARGETS, firstDay: DAY });
    expect(history([]).results.get(DAY)!.stars.food).toBe(false);
    const full = meal('dinner', { protein: 3.5, fiber: 3, starch: 3.5 });
    expect(history([full, meal('water', { water: 2 })]).results.get(DAY)).toMatchObject({ food: 100, starCount: 4 });
  });
});

it('takes meals for today, and for yesterday until 6 pm', () => {
  expect(mealDays(at(DAY, 9), '2026-11-02')).toEqual(['2026-12-24', DAY]);
  expect(mealDays(at(DAY, 17, 59), '2026-11-02')).toEqual(['2026-12-24', DAY]);
  expect(mealDays(at(DAY, 18), '2026-11-02')).toEqual([DAY]);
  expect(mealDays(at(DAY, 0, 30), '2026-11-02')).toEqual(['2026-12-24', DAY]);
  // Nobody has a yesterday on their first day.
  expect(mealDays(at(DAY, 9), DAY)).toEqual([DAY]);
});
