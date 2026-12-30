import type { Page } from '@playwright/test';
import { addDays, at, weekStart } from '../src/domain/day';
import { longDate } from '../src/domain/format';
import { perfect } from '../src/domain/testing';
import { day, enter, expect, largeText, makePerson, said, shot, sound, sql, test, TODAY } from './support';
import { comeBack, onPhone } from './phone';

const RUN = 56;
const WALK = 79;
const WEIGHTS = 81;
const session = (kind: number, d: string, from: [number, number], minutes: number) => {
  const start = at(d, ...from).getTime();
  return { kind, start, end: start + minutes * 60_000 };
};
const run = session(RUN, TODAY, [7, 0], 32);
const walk = session(WALK, TODAY, [18, 0], 25);
const weights = session(WEIGHTS, TODAY, [17, 0], 45);
const data = (...workouts: ReturnType<typeof session>[]) => ({ steps: [{ day: TODAY, steps: 9_481 }], sleep: [], workouts });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const choice = (page: Page, name: string) => page.getByRole('radio', { name: new RegExp(`^${name}`) });
const asks = (page: Page, title: string) => expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
const workoutsOf = async (id: string) =>
  (await sql('select day::text as day, workouts from public.health_days where user_id = $1 order by day', [id])).map((r) => [r.day, r.workouts]);
const checkInOf = async (id: string) =>
  (await sql('select exercise, exercise_type, intensity from public.checkins where user_id = $1 and day = $2', [id, TODAY]))[0];

/** From opening to the question about exercise. */
async function toExercise(page: Page) {
  await page.getByRole('button', { name: 'Start check-in' }).click();
  await button(page, 'Next').click();
  await asks(page, 'How many steps did you walk today?');
  await button(page, 'Next').click();
  await asks(page, 'Did you exercise today?');
}

test('a run on the watch fills in the exercise and its type, up to the saved check-in', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { data: data(run, walk) });
  await enter(page, who);
  await expect.poll(() => workoutsOf(who.id)).toEqual([[TODAY, [{ kind: RUN, minutes: 32 }]]]);
  await toExercise(page);
  await expect(choice(page, 'Yes')).toBeChecked();
  await expect(page.getByText('On your watch: Run 32m')).toBeVisible();
  await shot(page, '16-1-exercise', true);
  await sound(page);
  await button(page, 'Next').click();
  await asks(page, 'Which type of exercise?');
  await expect(choice(page, 'Endurance')).toBeChecked();
  await shot(page, '16-2-type', true);
  await sound(page);
  await button(page, 'Next').click();

  // How hard it was is not guessed.
  await asks(page, 'How intense was it?');
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(button(page, 'Next')).toBeDisabled();
  await choice(page, 'Moderate').check({ force: true });
  await button(page, 'Next').click();
  await choice(page, '1-2 hours').check({ force: true });
  await button(page, 'Next').click();
  for (let i = 0; i < 5; i++) await button(page, 'None').click();
  await asks(page, 'How much water did you drink today?');
  await button(page, 'Save').click();
  await expect.poll(() => checkInOf(who.id)).toEqual({ exercise: 'done', exercise_type: 'cardio', intensity: 'moderate' });
});

test('a walk is not exercise, and no workout is not a missed day', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { data: data(walk) });
  await enter(page, who);
  await expect.poll(() => workoutsOf(who.id)).toEqual([[TODAY, []]]);
  await toExercise(page);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(page.getByText('On your watch')).toHaveCount(0);
  await expect(button(page, 'Next')).toBeDisabled();

  // Weights that arrive while the question is open fill it in.
  await comeBack(page, { data: data(walk, weights) });
  await expect(choice(page, 'Yes')).toBeChecked();
  await expect(page.getByText('On your watch: Weights 45m')).toBeVisible();
  // A run as well makes it both.
  await comeBack(page, { data: data(walk, weights, run) });
  await expect(page.getByText('On your watch: Run 32m, Weights 45m')).toBeVisible();
  await button(page, 'Next').click();
  await expect(choice(page, 'Hybrid')).toBeChecked();
});

test('an answer by hand wins, and stays when the watch says something new', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { data: data(run) });
  await enter(page, who);
  await toExercise(page);
  await choice(page, 'Took a rest day').check({ force: true });
  await comeBack(page, { data: data(run, weights) });
  await expect(page.getByText('On your watch: Run 32m, Weights 45m')).toBeVisible();
  await expect(choice(page, 'Took a rest day')).toBeChecked();
  await button(page, 'Next').click();
  await asks(page, 'For how long did you experience hunger today?');
  await button(page, 'Back').click();
  await choice(page, 'Yes').check({ force: true });
  await button(page, 'Next').click();
  await expect(choice(page, 'Hybrid')).toBeChecked();
  await choice(page, 'Strength').check({ force: true });
  await button(page, 'Next').click();
  await asks(page, 'How intense was it?');
  await button(page, 'Back').click();
  await expect(choice(page, 'Strength')).toBeChecked();
});

test('a saved check-in stays as it was answered, and asks for the type when a no becomes a yes', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY, { exercise: 'missed', exerciseType: null, intensity: null })] });
  await onPhone(page, { data: data(run) });
  await enter(page, who);
  await expect.poll(async () => (await workoutsOf(who.id)).length).toBe(1);
  await page.getByRole('button', { name: /^Check-in complete/ }).click();
  await page.getByRole('button', { name: /^Exercise/ }).click();
  await expect(choice(page, 'No, missed it')).toBeChecked();
  await expect(page.getByText('On your watch: Run 32m')).toBeVisible();
  await choice(page, 'Yes').check({ force: true });
  await button(page, 'Next').click();
  await asks(page, 'Which type of exercise?');
  await expect(choice(page, 'Endurance')).toBeChecked();
  await button(page, 'Next').click();
  await choice(page, 'High').check({ force: true });
  await button(page, 'Save').click();
  await expect.poll(() => checkInOf(who.id)).toEqual({ exercise: 'done', exercise_type: 'cardio', intensity: 'hard' });
});

test('the Watch page shows the last workout, and one deleted on the watch goes away', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await onPhone(page, { data: data(session(RUN, day(-1), [7, 0], 32), session(WEIGHTS, day(-1), [8, 0], 45)), fontScale: 2 });
  await enter(page, who);
  await page.getByRole('link', { name: 'Profile' }).last().click();
  await page.getByRole('link', { name: /^Watch / }).click();
  await largeText(page);
  const row = page.getByRole('listitem').filter({ hasText: 'Workouts' });
  await expect.poll(() => said(row)).toBe('WorkoutsYesterdayRun 32m, Weights 45m');
  await shot(page, '16-3-watch-large', true);
  await sound(page);
  await comeBack(page, { data: data() });
  await expect.poll(() => said(row)).toBe('WorkoutsNothing in the last 30 days');
  await expect.poll(async () => (await workoutsOf(who.id))[0]).toEqual([day(-1), []]);
});

const seen = (d: string, ...workouts: { kind: number; minutes: number }[]) => ({ day: d, steps: 8_000, sleepMinutes: 450, workouts });
const aRun = { kind: RUN, minutes: 32 };
const someWeights = { kind: WEIGHTS, minutes: 45 };
/** The Monday of last week, a week that is over whatever day the tests run. */
const MON = addDays(weekStart(TODAY), -7);
const on = (n: number) => addDays(MON, n);

test('Home shows a workout as soon as the watch has it, and next to the answer later', async ({ page }) => {
  const who = await makePerson({ firstDay: TODAY });
  await onPhone(page, { data: data() });
  await enter(page, who);
  const tile = page.getByRole('link', { name: /^Exercise / });
  await expect(tile).toHaveAccessibleName('Exercise Nothing yet 0 of 4 this week');
  await comeBack(page, { data: data(run) });
  await expect(tile).toHaveAccessibleName('Exercise Run 32m 1 of 4 this week');
  // The line of the week draws itself first.
  await page.waitForTimeout(1_500);
  await shot(page, '16-4-home', true);
  await sound(page);
  // The day says it too, before its check-in.
  await page.getByRole('button', { name: new RegExp(`^${longDate(TODAY)}`) }).click();
  await expect(page.getByRole('dialog').getByText('On your watch: Run 32m')).toBeVisible();
  await shot(page, '16-5-open-day');
  await sound(page);
});

test('a logged day keeps its answer, with the workouts below it', async ({ page }) => {
  const who = await makePerson({
    firstDay: TODAY,
    checkIns: [perfect(TODAY, { exercise: 'rest', exerciseType: null, intensity: null })],
    health: [seen(TODAY, aRun, someWeights)],
  });
  await enter(page, who);
  // The answer decides what counts.
  await expect(page.getByRole('link', { name: /^Exercise / })).toHaveAccessibleName('Exercise Rest day Run 32m, Weights 45m 0 of 4 this week');
  await page.getByRole('button', { name: new RegExp(`^${longDate(TODAY)}`) }).click();
  const row = page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Exercise' });
  await expect(row).toContainText('Rest day');
  await expect(row).toContainText('On your watch: Run 32m, Weights 45m');
  await shot(page, '16-6-logged-day');
  await sound(page);
});

test('Stats counts a workout without a check-in, and adds up the week and eight weeks', async ({ page }) => {
  const who = await makePerson({
    firstDay: day(-70),
    checkIns: [perfect(on(0), { exerciseType: 'cardio', intensity: 'hard' })],
    health: [seen(on(-7), aRun), seen(on(0), aRun), seen(on(2), someWeights), seen(on(3)), seen(on(4), aRun)],
  });
  await enter(page, who, '/stats');
  await page.getByRole('button', { name: 'Earlier week', exact: true }).click();
  const card = page.getByRole('region', { name: 'Exercise', exact: true });
  await expect(card).toContainText('Out of 3 logged, goal 4 a week');
  await expect(card).toContainText('1 star from 1 check-in');
  await expect(card).toContainText('Strength 1, endurance 2. A taller bar was harder. A day that only the watch knows has a low bar.');
  const totals = async () => Promise.all((await card.getByRole('listitem').all()).map(said));
  expect(await totals()).toEqual(['Run2 times 1h 4m', 'Weights1 time 45m']);
  const days = await Promise.all((await card.getByRole('row').all()).map(said));
  expect(days.slice(0, 4)).toEqual([
    `${longDate(on(0))}Endurance, high intensity, star`,
    `${longDate(on(1))}nothing logged`,
    `${longDate(on(2))}Strength, from the watch`,
    `${longDate(on(3))}nothing logged`,
  ]);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  await expect(card.locator('[data-bar="reached"]')).toHaveCount(3);
  await card.screenshot({ path: 'e2e/shots/16-7-stats.png' });
  await sound(page);
  await page.getByRole('radio', { name: '8 weeks', exact: true }).click();
  await expect.poll(totals).toEqual(['Run3 times 1h 36m', 'Weights1 time 45m']);
  await largeText(page);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await card.screenshot({ path: 'e2e/shots/16-8-stats-large.png' });
  await sound(page);
});
