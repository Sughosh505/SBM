import type { Page } from '@playwright/test';
import { perfect } from '../src/domain/testing';
import { addDays } from '../src/domain/day';
import { weekdayName } from '../src/domain/format';
import { API, day, enter, expect, largeText, last, makePerson, shot, someWeeks, sound, sql, test, TODAY } from './support';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const asks = (page: Page, text: string | RegExp) => expect(page.getByRole('heading', { level: 1, name: text })).toBeVisible();
const pick = async (page: Page, label: string) => {
  await page.getByRole('radio', { name: label }).check();
  await button(page, 'Next').click();
};
const type = async (page: Page, name: string, value: string, go = 'Next') => {
  await page.getByLabel(`${name}, as a number`).fill(value);
  await button(page, go).click();
};
const row = async (id: string, on = TODAY) => (await sql('select * from public.checkins where user_id = $1 and day = $2', [id, on]))[0];

/** Protein to water, all on target. */
const eatWell = async (page: Page, water = '2.25') => {
  await type(page, 'Protein', '3.5');
  await type(page, 'Fiber', '3');
  await type(page, 'Starch', '3.5');
  await type(page, 'Fun foods', '1');
  await type(page, 'Milk or curd', '1');
  await type(page, 'Water', water, 'Save');
};

test('a whole check-in by hand, with four stars at the end', async ({ page }) => {
  const past = someWeeks(2);
  const who = await makePerson({ ...past, health: [] });
  await enter(page, who, '/check-in');

  await asks(page, 'How many hours did you sleep last night?');
  await expect(page.getByText('8h', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('That meets your goal of 8h.')).toBeVisible();
  await button(page, 'Less sleep').click();
  await expect(page.getByText('15m under your goal of 8h.')).toBeVisible();
  await shot(page, '04-1-sleep');
  await sound(page);
  await button(page, 'Next').click();

  await asks(page, 'How many steps did you walk today?');
  await expect(button(page, 'None')).toBeVisible();
  await page.getByLabel('Steps, as a number').fill('9481');
  await page.getByLabel('Steps, as a number').press('Enter');
  await expect(page.getByText('2,519 to go for your goal of 12,000.')).toBeVisible();
  await button(page, 'More steps').click();
  await expect(page.getByLabel('Steps, as a number')).toHaveValue('9,500');
  await page.getByLabel('Steps, as a number').fill('12500');
  await page.getByLabel('Steps, as a number').blur();
  await shot(page, '04-2-steps');
  await sound(page);
  await button(page, 'Next').click();

  await asks(page, 'Did you exercise today?');
  await expect(button(page, 'Next')).toBeDisabled();
  await expect(page.getByText(/^\d of 4 days done this week\. A rest day keeps its star up to 3 times a week\.$/)).toBeVisible();
  await page.getByRole('radio', { name: 'Yes' }).check();
  await shot(page, '04-3-exercise');
  await sound(page);
  await button(page, 'Next').click();
  await asks(page, 'Which type of exercise?');
  await pick(page, 'Strength');
  await asks(page, 'How intense was it?');
  await shot(page, '04-4-effort');
  await pick(page, 'Moderate');
  await asks(page, 'For how long did you experience hunger today?');
  await page.getByRole('radio', { name: '1-2 hours' }).check();
  await shot(page, '04-5-hunger');
  await sound(page);
  await button(page, 'Next').click();

  await asks(page, 'How many protein servings did you have today?');
  await expect(page.getByText('Your goal is 3.5.')).toBeVisible();
  const protein = page.getByRole('slider', { name: 'Protein' });
  await protein.focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('That meets your goal of 3.5.')).toBeVisible();
  await expect(protein).toHaveAttribute('aria-valuetext', '3.5 servings');
  await shot(page, '04-6-protein');
  await sound(page);
  await button(page, 'Next').click();
  await type(page, 'Fiber', '3');
  await type(page, 'Starch', '3.5');
  await type(page, 'Fun foods', '0', 'None');
  await type(page, 'Milk or curd', '1');
  await asks(page, 'How much water did you drink today?');
  await page.getByLabel('Water, as a number').fill('2.25');
  await page.getByLabel('Water, as a number').blur();
  await expect(page.getByText('That is 9 glasses. That meets your goal of 2 litres.')).toBeVisible();
  await shot(page, '04-7-water');
  await button(page, 'Save').click();

  await asks(page, 'All four stars');
  await expect(page.getByLabel('Food: star earned')).toBeVisible();
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(700);
  await shot(page, '04-8-four-stars');
  await sound(page);
  await button(page, 'Continue').click();
  await expect(page).toHaveURL('/');

  expect(await row(who.id)).toMatchObject({
    sleep_minutes: 465, steps: 12_500, sleep_source: 'typed', steps_source: 'typed',
    exercise: 'done', exercise_type: 'strength', intensity: 'moderate', hunger: 'short',
    protein: 3.5, fiber: 3, starch: 3.5, fun: 0, milk: 1, water: 2.25,
    targets: { sleepMinutes: 480, steps: 12_000, exerciseDays: 4, foodPoints: 62, protein: 3.5, fiber: 3, starch: 3.5, milk: 1, fun: 1, water: 2 },
  });
});

test('the watch fills in sleep and steps, and a typed number wins', async ({ page }) => {
  const who = await makePerson({ health: [{ day: TODAY, steps: 9_481, sleepMinutes: 455 }] });
  await enter(page, who, '/check-in');
  await expect(page.getByText('7h 35m', { exact: true })).toBeVisible();
  await expect(page.getByText('From your watch')).toBeVisible();
  await button(page, 'Next').click();
  await expect(page.getByLabel('Steps, as a number')).toHaveValue('9,481');
  await shot(page, '04-watch');
  await button(page, 'Less steps').click();
  await expect(page.getByLabel('Steps, as a number')).toHaveValue('9,450');
  await button(page, 'Use 9,481 from your watch').click();
  await expect(page.getByLabel('Steps, as a number')).toHaveValue('9,481');
  await type(page, 'Steps', '10000');
  await pick(page, 'Took a rest day');
  await asks(page, 'For how long did you experience hunger today?');
  await pick(page, 'Was not hungry at all');
  await eatWell(page);
  await asks(page, 'Three stars today');
  await expect(page.getByLabel('Steps: no star')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await shot(page, '04-three-stars');
  expect(await row(who.id)).toMatchObject({
    sleep_minutes: 455, sleep_source: 'watch', steps: 10_000, steps_source: 'typed',
    exercise: 'rest', exercise_type: null, intensity: null,
  });
});

test('a half-finished check-in is picked up where it stopped', async ({ page }) => {
  const who = await makePerson();
  await enter(page, who, '/check-in');
  await button(page, 'Next').click();
  await type(page, 'Steps', '8000');
  await asks(page, 'Did you exercise today?');
  await page.reload();
  await asks(page, 'Did you exercise today?');
  await button(page, 'Back').click();
  await expect(page.getByLabel('Steps, as a number')).toHaveValue('8,000');
  await button(page, 'Close').click();
  await expect(page).toHaveURL('/');
  expect(await row(who.id)).toBeUndefined();
});

test('no internet: it is kept on the phone and sent later', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY, { water: 1 })] });
  await enter(page, who, '/check-in');
  await asks(page, 'Your answers');
  await page.route(API, (r) => r.abort());
  await page.getByRole('button', { name: /^Water/ }).click();
  await type(page, 'Water', '3', 'Save');
  // Back in the list where the person left it.
  await expect(page.getByRole('button', { name: 'Water 3 litres' })).toBeInViewport({ ratio: 1 });
  expect((await row(who.id))?.water).toBe(1);
  // The app is closed, and opened again with internet.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Water 3 litres' })).toBeVisible();
  await page.unroute(API);
  await page.reload();
  await expect.poll(async () => (await row(who.id))?.water).toBe(3);
});

test('a first save without internet says where it is', async ({ page }) => {
  const who = await makePerson();
  await enter(page, who, '/check-in');
  await button(page, 'Next').click();
  await type(page, 'Steps', '3000');
  await pick(page, 'No');
  await pick(page, 'Hungry most of the time');
  for (const name of ['Protein', 'Fiber', 'Starch', 'Fun foods', 'Milk or curd']) await type(page, name, '0', 'None');
  await page.route(API, (r) => r.abort());
  await type(page, 'Water', '1', 'Save');
  await expect(page.getByText('Saved on this phone. It will be sent when there is internet.')).toBeVisible();
  await asks(page, 'One star today');
  await shot(page, '04-saved-offline');
  await page.unroute(API);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(async () => (await row(who.id))?.steps).toBe(3_000);
});

test('answers can be changed, and a changed one can ask for more', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY, { exercise: 'rest', exerciseType: null, intensity: null })] });
  await enter(page, who, '/check-in');
  await asks(page, 'Your answers');
  await shot(page, '04-review');
  await sound(page);
  await page.getByRole('button', { name: 'Exercise Took a rest day' }).click();
  await expect(button(page, 'Save')).toBeVisible();
  await pick(page, 'Yes');
  await asks(page, 'Which type of exercise?');
  await pick(page, 'Endurance');
  await asks(page, 'How intense was it?');
  await page.getByRole('radio', { name: 'High' }).check();
  await button(page, 'Save').click();
  await expect(page.getByRole('button', { name: 'Intensity High' })).toBeVisible();
  // The answer that was opened lights up, and no other.
  await expect(page.locator('.lit')).toHaveCount(1);
  await expect(page.getByRole('listitem').filter({ has: page.locator('.lit') })).toContainText('ExerciseYes');
  expect(await row(who.id)).toMatchObject({ exercise: 'done', exercise_type: 'cardio', intensity: 'hard' });
  // Going back from an edit keeps the old answer.
  await page.getByRole('button', { name: /^Steps/ }).click();
  await page.getByLabel('Steps, as a number').fill('5');
  await button(page, 'Back').click();
  await expect(page.getByRole('button', { name: 'Steps 12,000' })).toBeVisible();
  await expect(page.locator('.lit')).toHaveCount(0);
});

test('a save the database refuses is told, not hidden', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY)] });
  await enter(page, who, '/check-in');
  await page.route('**/api/save', (r) => r.fulfill({ status: 400, json: { result: 'refused', code: '23514' } }));
  await page.getByRole('button', { name: /^Water/ }).click();
  await type(page, 'Water', '4', 'Save');
  await expect(page.getByRole('alert')).toHaveText('That could not be saved. Try again in a minute.');
  await page.unroute('**/api/save');
  await button(page, 'Save').click();
  await expect(page.getByRole('button', { name: 'Water 4 litres' })).toBeVisible();
});

test('the next morning it asks about yesterday', async ({ page }) => {
  const at = last(10);
  const who = await makePerson({ firstDay: day(-5) });
  await enter(page, who, '/check-in', at);
  const yesterday = addDays(TODAY, at.getDate() === new Date(`${TODAY}T12:00`).getDate() ? -1 : 0);
  await asks(page, `How many hours did you sleep on ${weekdayName(addDays(yesterday, -1))} night?`);
  await button(page, 'Next').click();
  await asks(page, 'How many steps did you walk yesterday?');
});

test('there is nothing to answer before the first evening', async ({ page }) => {
  const at = last(10);
  const who = await makePerson({ firstDay: `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}` });
  await enter(page, who, '/check-in', at);
  await expect(page).toHaveURL('/');
});

test('help says what one serving is, and closes in every usual way', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY)] });
  await enter(page, who, '/check-in');
  await page.getByRole('button', { name: /^Protein/ }).click();
  const help = button(page, 'What counts as protein?');
  const sheet = page.getByRole('dialog', { name: 'Protein' });
  await help.click();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('Low fat paneer')).toBeVisible();
  await shot(page, '04-help');
  await sound(page);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await help.click();
  await page.mouse.click(195, 40);
  await expect(sheet).toBeHidden();
  await help.click();
  await page.waitForTimeout(500);
  const box = (await sheet.locator('header').boundingBox())!;
  await page.mouse.move(195, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(195, box.y + 220, { steps: 6 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();
  await help.click();
  await button(page, 'Got it').click();
  // The page does not wait for the sheet to finish leaving.
  await page.getByLabel('Protein, as a number').fill('2');
  await expect(page.getByRole('slider', { name: 'Protein' })).toHaveValue('2');
  await expect(sheet).toBeHidden();
  await asks(page, 'How many protein servings did you have today?');
});

test('every question fits with large text on a small phone', async ({ page }) => {
  const who = await makePerson({ ...someWeeks(1), health: [{ day: TODAY, steps: 9_481, sleepMinutes: 455 }] });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who, '/check-in');
  await asks(page, 'How many hours did you sleep last night?');
  await largeText(page);
  await sound(page);
  await shot(page, '04-large-1', true);
  await button(page, 'Next').click();
  await asks(page, /steps/);
  await sound(page);
  await shot(page, '04-large-2', true);
  await button(page, 'Next').click();
  await asks(page, 'Did you exercise today?');
  await sound(page);
  await pick(page, 'Yes');
  await sound(page);
  await pick(page, 'Endurance');
  await sound(page);
  await shot(page, '04-large-3', true);
  await pick(page, 'High');
  await sound(page);
  await pick(page, '3-4 hours');
  await sound(page);
  await eatWell(page);
  await asks(page, 'Three stars today');
  await sound(page);
  await shot(page, '04-large-4', true);
});

test('with reduced motion there is no confetti', async ({ page }) => {
  const who = await makePerson();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who, '/check-in');
  await button(page, 'Next').click();
  await type(page, 'Steps', '12000');
  await pick(page, 'Took a rest day');
  await pick(page, '1-2 hours');
  await eatWell(page);
  await asks(page, 'All four stars');
  await expect(page.getByText('100', { exact: true }).first()).toBeVisible();
  const painted = await page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width);
  expect(painted).toBe(300);
});
