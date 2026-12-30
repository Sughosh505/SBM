import type { Page } from '@playwright/test';
import { emptyMeal } from '../src/domain/meals';
import { perfect } from '../src/domain/testing';
import { EATEN, type Meal, type MealId } from '../src/domain/types';
import { API, day, enter, expect, largeText, last, makePerson, said, shot, sound, sql, test, TODAY } from './support';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const meal = (id: MealId, change: Partial<Meal> = {}, on = TODAY): Meal => ({ ...emptyMeal(on, id), ...change });
const rows = (id: string) => sql('select * from public.meals where user_id = $1 order by day, meal', [id]);
const checkIn = async (id: string, on = TODAY) => (await sql('select * from public.checkins where user_id = $1 and day = $2', [id, on]))[0];
const total = (page: Page) => said(page.locator('main dl'));
/** Taps plus until a food has this many servings more. */
const add = async (page: Page, food: string, servings: number) => {
  for (let i = 0; i < servings * 2; i++) await button(page, `More ${food}`).click();
};
const saved = async (page: Page) => {
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};

test('meals add up, and the check-in starts from them', async ({ page }) => {
  const who = await makePerson();
  await enter(page, who);
  await page.getByRole('link', { name: 'Meals' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Meals' })).toBeVisible();
  await expect.poll(() => total(page)).toBe('Protein0 of 3.5Fiber0 of 3Starch0 of 3.5Fun foods0, up to 1Milk or curd0, up to 1');
  await expect(page.getByText(/^Your check-in/)).toHaveCount(0);
  await shot(page, '15-1-empty', true);
  await sound(page);

  await button(page, 'Breakfast Nothing added yet').click();
  await expect(button(page, 'Save')).toBeDisabled();
  await expect(button(page, 'Less protein')).toBeDisabled();
  await add(page, 'protein', 1);
  await add(page, 'starch', 1.5);
  await button(page, 'Less starch').click();
  await expect(page.getByRole('status', { name: 'Starch servings' })).toContainText('1');
  await shot(page, '15-2-breakfast');
  await sound(page);
  await saved(page);
  await expect(button(page, 'Breakfast 1 protein, 1 starch')).toBeVisible();

  await button(page, 'Lunch Nothing added yet').click();
  await add(page, 'protein', 1.5);
  await add(page, 'fiber', 1);
  await saved(page);
  await button(page, 'Add another meal').click();
  await expect(page.getByRole('dialog', { name: 'Another meal' })).toBeVisible();
  await page.getByLabel('Name').fill('Evening tea');
  await add(page, 'milk or curd', 0.5);
  await shot(page, '15-3-another');
  await sound(page);
  await saved(page);
  for (let i = 0; i < 3; i++) await button(page, 'Add a glass').click();
  await expect(page.getByRole('region', { name: 'Water' })).toContainText('3 glasses');
  await expect.poll(() => total(page)).toBe('Protein2.5 of 3.5Fiber1 of 3Starch1 of 3.5Fun foods0, up to 1Milk or curd0.5, up to 1');
  await shot(page, '15-4-added', true);
  await sound(page);
  await expect.poll(async () => (await rows(who.id)).map((r) => [r.meal, r.name, Number(r.protein), Number(r.water)])).toEqual([
    ['breakfast', null, 1, 0], ['extra-1', 'Evening tea', 0, 0], ['lunch', null, 1.5, 0], ['water', null, 0, 0.75],
  ]);

  // The check-in starts from what they add up to, and one of the numbers is changed there.
  await page.getByRole('link', { name: 'Home' }).click();
  await button(page, 'Start check-in').click();
  await button(page, 'Next').click();
  await button(page, 'None').click();
  await page.getByRole('radio', { name: 'Took a rest day' }).check();
  await button(page, 'Next').click();
  await page.getByRole('radio', { name: '1-2 hours' }).check();
  await button(page, 'Next').click();
  await expect(page.getByLabel('Protein, as a number')).toHaveValue('2.5');
  await expect(page.getByText('From your meals')).toBeVisible();
  await shot(page, '15-5-check-in');
  await sound(page);
  await button(page, 'Next').click();
  await expect(page.getByLabel('Fiber, as a number')).toHaveValue('1');
  await button(page, 'More fiber').click();
  await expect(button(page, 'Use 1 from your meals')).toBeVisible();
  await button(page, 'Next').click();
  await expect(page.getByLabel('Starch, as a number')).toHaveValue('1');
  await button(page, 'Next').click();
  // No meal had any, which is an answer too.
  await expect(page.getByLabel('Fun foods, as a number')).toHaveValue('0');
  await button(page, 'Next').click();
  await expect(page.getByLabel('Milk or curd, as a number')).toHaveValue('0.5');
  await button(page, 'Next').click();
  await expect(page.getByLabel('Water, as a number')).toHaveValue('0.75');
  await expect(page.getByText('From Meals')).toBeVisible();
  await button(page, 'Save').click();
  await expect(button(page, 'Continue')).toBeVisible();
  expect(await checkIn(who.id)).toMatchObject({
    protein: 2.5, fiber: 1.5, starch: 1, fun: 0, milk: 0.5, water: 0.75, from_meals: ['protein', 'starch', 'fun', 'milk', 'water'],
  });
});

test('a dinner added after the check-in still counts, except where a number was set by hand', async ({ page }) => {
  const who = await makePerson({
    meals: [meal('lunch', { protein: 2, starch: 1 })],
    checkIns: [perfect(TODAY, { protein: 2, starch: 1, fiber: 3, fromMeals: ['protein', 'starch'] })],
  });
  await enter(page, who, '/meals');
  await button(page, 'Dinner Nothing added yet').click();
  await add(page, 'protein', 1.5);
  await add(page, 'fiber', 1);
  await add(page, 'starch', 2);
  await saved(page);
  await expect(page.getByText('Your check-in keeps the number you set there for fiber, fun foods and milk or curd.')).toBeVisible();
  await shot(page, '15-6-after');
  await sound(page);
  await page.getByRole('link', { name: 'Home' }).click();
  await button(page, 'Check-in complete').click();
  await expect(button(page, 'Protein 3.5 servings')).toBeVisible();
  await expect(button(page, 'Starch 3 servings')).toBeVisible();
  // Set by hand, and handed back to the meals.
  await button(page, 'Fiber 3 servings').click();
  await button(page, 'Use 1 from your meals').click();
  await button(page, 'Save').click();
  await expect(button(page, 'Fiber 1 serving')).toBeVisible();
  expect(await checkIn(who.id)).toMatchObject({ protein: 3.5, fiber: 1, starch: 3, from_meals: ['protein', 'fiber', 'starch'] });
});

test('a meal can be changed and taken away, and the check-in goes along', async ({ page }) => {
  const who = await makePerson({
    meals: [meal('lunch', { protein: 2 }), meal('extra-1', { name: 'Tea', milk: 1 })],
    checkIns: [perfect(TODAY, { protein: 2, fiber: 0, starch: 0, fun: 0, milk: 1, fromMeals: EATEN.filter((id) => id !== 'water') })],
  });
  await enter(page, who, '/meals');
  await expect(page.getByText('Your check-in is saved, and follows what you add here.')).toBeVisible();
  await button(page, 'Lunch 2 protein').click();
  await button(page, 'Less protein').click();
  await saved(page);
  await expect(button(page, 'Lunch 1.5 protein')).toBeVisible();
  await button(page, 'Tea 1 milk or curd').click();
  await button(page, 'Remove this meal').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Tea', { exact: true })).toHaveCount(0);
  await expect.poll(() => total(page)).toContain('Protein1.5 of 3.5');
  await page.reload();
  await expect(button(page, 'Lunch 1.5 protein')).toBeVisible();
  await expect(page.getByText('Tea', { exact: true })).toHaveCount(0);
  await page.goto('/check-in');
  await expect(button(page, 'Protein 1.5 servings')).toBeVisible();
  await expect(button(page, 'Milk or curd 0 servings')).toBeVisible();
});

test('until 6 pm yesterday can still be filled in', async ({ page }) => {
  const at = last(10);
  const today = at.toLocaleDateString('en-CA');
  const who = await makePerson({ firstDay: day(-5), meals: [meal('lunch', { protein: 2 }, today)] });
  await enter(page, who, '/meals', at);
  await expect(page.getByRole('radio', { name: 'Today' })).toBeChecked();
  await expect(button(page, 'Lunch 2 protein')).toBeVisible();
  await page.getByRole('radio', { name: 'Yesterday' }).check();
  await expect(page.getByRole('heading', { name: 'All of yesterday' })).toBeVisible();
  await button(page, 'Lunch Nothing added yet').click();
  await add(page, 'fiber', 1);
  await saved(page);
  await button(page, 'Add a glass').click();
  await shot(page, '15-7-yesterday');
  await sound(page);
  await expect.poll(async () => (await rows(who.id)).filter((r) => r.day !== today).map((r) => [r.meal, Number(r.fiber), Number(r.water)])).toHaveLength(2);
  // At 6 pm that check-in closes, and with it the day.
  await page.clock.setFixedTime(last(18, 30));
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Yesterday' })).toHaveCount(0);
});

test('no internet: meals are kept on the phone and sent later', async ({ page }) => {
  const who = await makePerson();
  await enter(page, who, '/meals');
  await expect(button(page, 'Lunch Nothing added yet')).toBeVisible();
  await page.route(API, (r) => r.abort());
  for (const [name, food] of [['Lunch', 'protein'], ['Dinner', 'fiber']] as const) {
    await button(page, `${name} Nothing added yet`).click();
    await add(page, food, 1);
    await saved(page);
  }
  for (let i = 0; i < 2; i++) await button(page, 'Add a glass').click();
  await expect(page.getByText('Your last change is safe on this phone.')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Dinner 1 fiber')).toBeVisible();
  expect(await rows(who.id)).toEqual([]);
  await page.unroute(API);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(async () => (await rows(who.id)).map((r) => r.meal)).toEqual(['dinner', 'lunch', 'water']);
});

test('a copy on the phone from before there were meals still opens', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY)] });
  await enter(page, who, '/meals');
  await expect(button(page, 'Lunch Nothing added yet')).toBeVisible();
  await page.evaluate((key) => {
    const { meals: _, ...old } = JSON.parse(localStorage.getItem(key)!);
    for (const c of old.checkIns) delete c.fromMeals;
    localStorage.setItem(key, JSON.stringify(old));
  }, `sbm.me.${who.id}`);
  await page.route(API, (r) => r.abort());
  await page.reload();
  await expect(button(page, 'Lunch Nothing added yet')).toBeVisible();
});

test('with the largest text on a narrow phone, and with motion switched off', async ({ page }) => {
  const who = await makePerson({ meals: [meal('lunch', { protein: 1.5, fiber: 1.5, starch: 1.5, fun: 0.5, milk: 0.5 }), meal('extra-1', { name: 'A long name for an evening snack', fun: 1 })] });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who, '/meals');
  await largeText(page);
  await expect(button(page, /^Lunch /)).toBeVisible();
  await shot(page, '15-large-1', true);
  await sound(page);
  await button(page, /^A long name/).click();
  await shot(page, '15-large-2');
  await sound(page);
});
