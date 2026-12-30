import type { Page } from '@playwright/test';
import { fullDate } from '../src/domain/format';
import { perfect } from '../src/domain/testing';
import { DEFAULT_TARGETS } from '../src/domain/types';
import { API, day, enter, expect, largeText, makePerson, shot, sound, sql, test } from './support';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
const link = (page: Page, name: string | RegExp) => page.getByRole('link', typeof name === 'string' ? { name, exact: true } : { name });
const sheet = (page: Page, name: string) => page.getByRole('dialog', { name });

const profileOf = async (id: string) => (await sql('select display_name, height_cm, start_weight_kg, goal_weight_kg from public.profiles where id = $1', [id]))[0];
const goalsOf = async (id: string) =>
  (await sql('select sleep_minutes, steps, exercise_days, food_points, protein, fiber, starch, milk, fun, water from public.targets where user_id = $1', [id]))[0];

/** Saves what is in the open sheet and waits for it to close. */
async function save(page: Page) {
  await button(page, 'Save').click();
  await expect(button(page, 'Saved')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
/**
 * To the goals the way a person goes. Not page.goto: with the clock held still, nothing animates on a
 * second load, so a sheet would never slide in.
 */
async function toGoals(page: Page) {
  if (new URL(page.url()).pathname === '/') await link(page, 'Profile').click();
  await link(page, /^Goals /).click();
  await expect(page).toHaveURL('/profile/goals');
}
/** Opens the goal whose row starts with this name, and hands back its sheet. */
async function goal(page: Page, name: string) {
  await button(page, new RegExp(`^${name} (?!points)`)).click();
  const open = sheet(page, `${name} goal`);
  await expect(open).toBeVisible();
  return open;
}

test('who is here, and changing what is known about them', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-23), weights: [{ day: day(-1), kg: 68.4 }] });
  await enter(page, who);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
  await expect(page.getByText(`Since ${fullDate(day(-23))}`)).toBeVisible();
  await expect(page.getByText(/^SBM version 1\.0\.\d+$/)).toBeVisible();
  await expect(button(page, 'Name Asha')).toBeVisible();
  await expect(button(page, 'Height 165 cm')).toBeVisible();
  await expect(button(page, 'Goal weight 63.0 kg')).toBeVisible();
  await shot(page, '08-1-profile', true);
  await sound(page);

  await button(page, 'Name Asha').click();
  const name = sheet(page, 'Your name').getByLabel('Name', { exact: true });
  await name.fill('   ');
  await expect(page.getByText('Write a name of 1 to 40 letters.')).toBeVisible();
  await expect(button(page, 'Save')).toBeDisabled();
  await expect(name).toHaveAttribute('maxlength', '40');
  await name.fill('  Meera ');
  await shot(page, '08-2-name');
  await sound(page);
  await save(page);
  await expect(button(page, 'Name Meera')).toBeVisible();

  await button(page, 'Height 165 cm').click();
  await button(page, 'More height').click();
  await button(page, 'More height').click();
  await shot(page, '08-3-height');
  await sound(page);
  await save(page);
  await expect(button(page, 'Height 167 cm')).toBeVisible();

  await button(page, 'Goal weight 63.0 kg').click();
  await page.getByLabel('Goal weight in kg').fill('61.5');
  await save(page);
  await expect(button(page, 'Goal weight 61.5 kg')).toBeVisible();
  await expect.poll(() => profileOf(who.id)).toEqual({ display_name: 'Meera', height_cm: 167, start_weight_kg: 70, goal_weight_kg: 61.5 });

  // Closing without saving changes nothing.
  await button(page, 'Height 167 cm').click();
  await button(page, 'Less height').click();
  await button(page, 'Close').click();
  await expect(button(page, 'Height 167 cm')).toBeVisible();

  await link(page, 'Home').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Good evening, Meera' })).toBeVisible();
  await link(page, /^Update weight/).click();
  await expect(page.getByText('to the next stop')).toContainText('66.5 kg');
});

test('the limits hold, and what was skipped can be set', async ({ page }) => {
  const who = await makePerson({
    firstDay: day(-20),
    profile: { height_cm: null, start_weight_kg: null, goal_weight_kg: null },
    weights: [{ day: day(-14), kg: 71 }, { day: day(-1), kg: 69 }],
  });
  await enter(page, who, '/profile');
  await expect(button(page, 'Height Not set')).toBeVisible();
  await button(page, 'Height Not set').click();
  const height = page.getByLabel('Height in cm');
  await height.fill('999');
  await height.blur();
  await expect(height).toHaveValue('230');
  await expect(button(page, 'More height')).toBeDisabled();
  await height.fill('5');
  await height.blur();
  await expect(height).toHaveValue('100');
  await expect(button(page, 'Less height')).toBeDisabled();
  await save(page);

  await button(page, 'Goal weight Not set').click();
  const kg = page.getByLabel('Goal weight in kg');
  await expect(kg).toHaveValue('69.0');
  await kg.fill('12');
  await kg.blur();
  await expect(kg).toHaveValue('30.0');
  await kg.fill('64');
  await save(page);
  await expect.poll(() => profileOf(who.id)).toEqual({ display_name: 'Asha', height_cm: 100, start_weight_kg: null, goal_weight_kg: 64 });
  // Without a weight from the first setup, the road starts at the first weigh-in: 5% below 71 kg.
  await link(page, 'Home').click();
  await link(page, /^Update weight/).click();
  await expect(page.getByText('to the next stop')).toContainText('67.5 kg');
  await button(page, 'Close').click();

  await toGoals(page);
  let open = await goal(page, 'Exercise');
  for (let i = 0; i < 3; i++) await button(page, 'More exercise').click();
  await expect(button(page, 'More exercise')).toBeDisabled();
  await expect(open.getByText('A goal of 7 days leaves no room for a rest day.')).toBeVisible();
  await button(page, 'Close').click();
  open = await goal(page, 'Water');
  const water = open.getByLabel('Water goal, as a number');
  await water.fill('40');
  await water.blur();
  await expect(water).toHaveValue('6');
  await water.fill('0');
  await water.blur();
  await expect(water).toHaveValue('0.5');
  await water.fill('2.1');
  await water.blur();
  await expect(water).toHaveValue('2');
  await button(page, 'Close').click();
  open = await goal(page, 'Steps');
  const steps = open.getByLabel('Steps goal, as a number');
  await steps.fill('3');
  await steps.blur();
  await expect(steps).toHaveValue('1,000');
  await expect(button(page, 'Less steps')).toBeDisabled();
});

/** Types a goal, reads the sentence that follows it, and saves. */
async function setGoal(page: Page, name: string, value: string, says: string) {
  const open = await goal(page, name);
  await open.getByLabel(`${name} goal, as a number`).fill(value);
  await expect(open.getByText(says)).toBeVisible();
  await save(page);
}

test('every goal can be changed, and says what gives a star', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who, '/profile');
  await link(page, /^Goals /).click();
  await expect(page).toHaveURL('/profile/goals');
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
  await expect(button(page, 'Back to the standard goals')).toHaveCount(0);
  for (const row of ['Sleep 8h a night', 'Steps 12,000 a day', 'Exercise 4 days a week', 'Food points 62 points a day', 'Protein 3.5 servings', 'Fiber 3 servings', 'Starch 3.5 servings', 'Fun foods Up to 1 serving', 'Milk or curd Up to 1 serving', 'Water 2 litres']) {
    await expect(button(page, row)).toBeVisible();
  }
  await shot(page, '08-4-goals', true);
  await sound(page);

  const open = await goal(page, 'Sleep');
  await expect(open.getByText('A star for 7h of sleep or more.')).toBeVisible();
  await button(page, 'Less sleep').click();
  await expect(open.getByText('A star for 6h 45m of sleep or more.')).toBeVisible();
  await shot(page, '08-5-sleep');
  await sound(page);
  await save(page);
  await setGoal(page, 'Steps', '9000', 'A star for 8,550 steps or more.');
  await setGoal(page, 'Exercise', '5', 'A star for each day you exercise, and for up to 2 rest days a week.');
  await setGoal(page, 'Food points', '70', 'A star for 70 points or more, out of 100.');
  await expect.poll(() => goalsOf(who.id)).toMatchObject({ sleep_minutes: 465, steps: 9000, exercise_days: 5, food_points: 70, protein: 3.5, water: 2 });
});

test('the food goals say what is on target, and lead to their part of the guide', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who, '/profile/goals');
  let open = await goal(page, 'Protein');
  await expect(open.getByText('On target: 3.5 to 5 servings.')).toBeVisible();
  await button(page, 'More protein').click();
  await expect(open.getByText('On target: 4 to 5.5 servings.')).toBeVisible();
  await shot(page, '08-6-protein');
  await sound(page);
  await save(page);

  await setGoal(page, 'Fiber', '4', 'On target: 4 servings or more.');
  await setGoal(page, 'Starch', '3', 'On target: 2.5 to 3 servings.');
  await setGoal(page, 'Fun foods', '0.5', 'On target: 0.5 servings or less.');
  await setGoal(page, 'Milk or curd', '2', 'On target: 2 servings or less.');
  await setGoal(page, 'Water', '2.75', 'On target: 2.75 litres or more.');

  await expect.poll(() => goalsOf(who.id)).toEqual({
    sleep_minutes: 480, steps: 12_000, exercise_days: 4, food_points: 62, protein: 4, fiber: 4, starch: 3, milk: 2, fun: 0.5, water: 2.75,
  });
  await expect(button(page, 'Water 2.75 litres')).toBeVisible();

  // A food goal leads to its part of the guide.
  open = await goal(page, 'Starch');
  await open.getByRole('link', { name: 'Open the food guide' }).click();
  await expect(page).toHaveURL('/food#starch');
  await expect(page.locator('#food-starch')).toBeVisible();
});

test('a new goal leaves the days gone by alone, and the standard goals come back', async ({ page }) => {
  const logged = day(-1);
  const who = await makePerson({ firstDay: day(-9), checkIns: [perfect(logged)] });
  await enter(page, who);
  await expect(link(page, '4 stars so far')).toBeVisible();
  await link(page, 'Profile').click();
  await toGoals(page);
  const open = await goal(page, 'Steps');
  await open.getByLabel('Steps goal, as a number').fill('20000');
  await save(page);
  await button(page, 'Back').click();
  await link(page, 'Home').click();
  await expect(link(page, '4 stars so far')).toBeVisible();
  await expect(link(page, /^Steps of 20,000 Nothing yet$/)).toBeVisible();
  const [kept] = await sql('select targets from public.checkins where user_id = $1 and day = $2', [who.id, logged]);
  expect(kept!.targets).toEqual(DEFAULT_TARGETS);

  await toGoals(page);
  await button(page, 'Back to the standard goals').click();
  const ask = sheet(page, 'Back to the standard goals?');
  await expect(ask).toBeVisible();
  await shot(page, '08-7-standard');
  await sound(page);
  await button(page, 'Keep my goals').click();
  await expect(button(page, 'Steps 20,000 a day')).toBeVisible();
  await button(page, 'Back to the standard goals').click();
  await button(page, 'Use the standard goals').click();
  await expect(button(page, 'Saved')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(page, 'Steps 12,000 a day')).toBeVisible();
  await expect(button(page, 'Back to the standard goals')).toHaveCount(0);
  await expect.poll(async () => (await goalsOf(who.id))!.steps).toBe(12_000);
  await button(page, 'Back').click();
  await expect(page).toHaveURL('/profile');
});

test('a goal saved without internet is sent later', async ({ page, context }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who, '/profile/goals');
  await expect(button(page, 'Water 2 litres')).toBeVisible();
  await context.setOffline(true);
  await goal(page, 'Water');
  await button(page, 'More water').click();
  await save(page);
  await expect(button(page, 'Water 2.25 litres')).toBeVisible();
  await expect(page.getByText('Your last change is safe on this phone.')).toBeVisible();
  await shot(page, '08-8-offline');
  await sound(page);
  expect((await goalsOf(who.id))!.water).toBe(2);
  await context.setOffline(false);
  await expect.poll(async () => (await goalsOf(who.id))!.water).toBe(2.25);
  await expect(page.getByText('Your last change is safe on this phone.')).toHaveCount(0);
});

test('help answers one question at a time, and can be linked to', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who, '/profile');
  await link(page, /^Help /).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Help' })).toBeVisible();
  const questions = page.getByRole('main').getByRole('heading', { level: 2 });
  await expect(questions).toHaveText([
    'When can I check in?', 'Can I change an answer later?', 'Can I add my food during the day?', 'What are the stars?', 'What are food points?', 'What is a serving?',
    'Does a rest day cost me a star?', 'What does the day score mean?', 'What happens if I miss a day?', 'What happens without internet?',
    'Why are my steps or my sleep missing?', 'Which workouts does the check-in know about?', 'Why did a reminder not come?', 'Who can see my answers?', 'I forgot my password',
  ]);
  await shot(page, '08-9-help', true);
  await sound(page);

  const q = (name: string) => button(page, name);
  await q('What are the stars?').click();
  await expect(page).toHaveURL('/profile/help#stars');
  await expect(q('What are the stars?')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#answer-stars')).toContainText('95% of your step goal');
  await q('Does a rest day cost me a star?').click();
  await expect(page).toHaveURL('/profile/help#rest');
  await expect(page.locator('#answer-stars')).toHaveCount(0);
  await expect(page.locator('#answer-rest')).toContainText('Your goal is 4 exercise days a week, so 3 rest days keep their star.');
  await shot(page, '08-10-rest');
  await sound(page);
  await page.reload();
  await expect(q('Does a rest day cost me a star?')).toHaveAttribute('aria-expanded', 'true');
  await q('Does a rest day cost me a star?').click();
  await expect(page).toHaveURL('/profile/help');

  for (const [question, label, path] of [
    ['Can I add my food during the day?', 'Open Meals', '/meals'],
    ['What is a serving?', 'Open the food guide', '/food'],
    ['Why are my steps or my sleep missing?', 'Open Watch', '/profile/watch'],
    ['Why did a reminder not come?', 'Open Reminders', '/profile/reminders'],
  ] as const) {
    await page.goto('/profile/help');
    await q(question).click();
    await link(page, label).click();
    await expect(page).toHaveURL(path);
  }

  // Straight to the last one, which is scrolled into view.
  await page.goto('/profile/help#password');
  await expect(q('I forgot my password')).toBeInViewport();
  await button(page, 'Back').click();
  await expect(page).toHaveURL('/profile');
});

const kept = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => /^sbm\.(me|outbox|draft|person|badges)|sbm\.session/.test(k)));

test('signing out asks first, and clears the phone', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who);
  // A check-in left half way is on the phone too.
  await button(page, 'Start check-in').click();
  await button(page, 'Next').click();
  await button(page, 'Close').click();
  // So are the badges that were looked at.
  await link(page, 'Stats').click();
  await page.getByRole('radio', { name: 'Progress' }).click();
  await expect(page.getByRole('heading', { name: 'Badges' })).toBeVisible();
  await link(page, 'Profile').click();
  expect((await kept(page)).length).toBeGreaterThanOrEqual(5);
  await button(page, 'Sign out').click();
  const ask = sheet(page, 'Sign out?');
  await expect(ask.getByText('To come back you need your email and password.')).toBeVisible();
  await expect(ask.getByRole('button', { name: 'Send them first' })).toHaveCount(0);
  await shot(page, '08-11-sign-out');
  await sound(page);
  await ask.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(ask).toHaveCount(0);
  await button(page, 'Sign out').click();
  await ask.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');
  expect(await kept(page)).toEqual([]);
  await page.reload();
  await expect(page).toHaveURL('/sign-in');
});

test('signing out with something unsent says so, and can send it first', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who, '/profile');
  await expect(button(page, 'Name Asha')).toBeVisible();
  await page.route(API, (route) => route.abort('internetdisconnected'));
  await button(page, 'Name Asha').click();
  await page.getByLabel('Name', { exact: true }).fill('Meera');
  await save(page);

  await button(page, 'Sign out').click();
  const ask = sheet(page, 'Sign out?');
  await expect(ask.getByText('If you sign out now they are lost.')).toBeVisible();
  await ask.getByRole('button', { name: 'Send them first' }).click();
  await expect(ask.getByRole('alert')).toHaveText('That did not work. Check the internet and try again.', { timeout: 20_000 });
  await shot(page, '08-12-unsent');
  await sound(page);

  await page.unroute(API);
  await ask.getByRole('button', { name: 'Send them first' }).click();
  await expect(ask.getByText('Everything is sent.')).toBeVisible({ timeout: 20_000 });
  expect((await profileOf(who.id))!.display_name).toBe('Meera');

  await ask.getByRole('button', { name: 'Stay signed in' }).click();
  await page.route(API, (route) => route.abort('internetdisconnected'));
  await button(page, 'Name Meera').click();
  await page.getByLabel('Name', { exact: true }).fill('Lost');
  await save(page);
  await button(page, 'Sign out').click();
  await ask.getByRole('button', { name: 'Sign out and lose them' }).click();
  await expect(page).toHaveURL('/sign-in');
  expect(await kept(page)).toEqual([]);
  expect((await profileOf(who.id))!.display_name).toBe('Meera');
});

test('with the largest text on a narrow phone, and with motion switched off', async ({ page }) => {
  const who = await makePerson({
    firstDay: day(-3),
    profile: { display_name: 'Venkataraghavan Subramaniam Iyengar', height_cm: null },
    targets: { steps: 40_000, exercise_days: 1 },
    checkIns: [perfect(day(-1))],
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who, '/profile');
  await largeText(page);
  await shot(page, '08-large-1', true);
  await sound(page);
  await button(page, /^Name /).click();
  await shot(page, '08-large-2');
  await sound(page);
  await page.keyboard.press('Escape');
  await button(page, /^Goal weight /).click();
  await shot(page, '08-large-3');
  await sound(page);
  await page.keyboard.press('Escape');
  await button(page, 'Sign out').click();
  await shot(page, '08-large-4');
  await sound(page);
  await page.keyboard.press('Escape');

  await link(page, /^Goals /).click();
  await largeText(page);
  await shot(page, '08-large-5', true);
  await sound(page);
  await goal(page, 'Milk or curd');
  await shot(page, '08-large-6');
  await sound(page);
  await page.keyboard.press('Escape');
  await goal(page, 'Sleep');
  await shot(page, '08-large-7');
  await sound(page);
  await page.keyboard.press('Escape');
  await button(page, 'Back to the standard goals').click();
  await shot(page, '08-large-8');
  await sound(page);
  await page.keyboard.press('Escape');

  await page.goto('/profile/help#rest');
  await largeText(page);
  await shot(page, '08-large-9');
  await sound(page);
});
