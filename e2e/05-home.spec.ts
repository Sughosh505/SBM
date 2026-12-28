import type { Locator, Page } from '@playwright/test';
import { toDay, weekday } from '../src/domain/day';
import { formatMinutes, formatNumber, longDate, weekRange } from '../src/domain/format';
import { buildHistory, summariseWeek, totalStars } from '../src/domain/history';
import { perfect } from '../src/domain/testing';
import { DEFAULT_TARGETS } from '../src/domain/types';
import { API, day, enter, EVENING, expect, largeText, last, makePerson, noteArrivals, said, shot, someWeeks, sound, sql, swipe, test, TODAY } from './support';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const cell = (page: Page, d: string) => button(page, new RegExp(`^${longDate(d)}, `));
const history = (seed: ReturnType<typeof someWeeks>) => buildHistory({ ...seed, targets: DEFAULT_TARGETS });
/** The middle of the row with the seven days. */
const row = async (page: Page) => {
  const box = (await cell(page, day(-weekday(TODAY))).boundingBox())!;
  return box.y + box.height / 2;
};

test('the day at a glance', async ({ page }) => {
  const past = someWeeks(3);
  const health = [...past.health, { day: TODAY, steps: 9_481, sleepMinutes: 430 }];
  const who = await makePerson({ ...past, health, weights: [{ day: day(-2), kg: 68.4 }] });
  await enter(page, who);
  await expect(page.getByRole('heading', { level: 1, name: 'Good evening, Asha' })).toBeVisible();
  const h = history({ ...past, health });
  await expect(link(page, `${totalStars(h)} stars so far`)).toBeVisible();
  await expect(link(page, /^Steps of 12,000 9,481$/)).toBeVisible();
  await expect(link(page, /^Sleep 7h 10m of 8h$/)).toBeVisible();
  // Yesterday was logged, and never stands in for today.
  await expect(link(page, /^Exercise Nothing yet \d of 4 this week$/)).toBeVisible();
  await expect(link(page, /^Food goal 62 points Protein Fiber/)).toBeVisible();
  await expect(page.getByRole('main').getByText('yesterday', { exact: false })).toHaveCount(0);
  await expect(page.getByText('For today. Open until 6 pm tomorrow')).toBeVisible();
  await shot(page, '05-1-home');
  await sound(page);

  const week = summariseWeek(h, TODAY, EVENING);
  const effort = page.getByRole('listitem').filter({ hasText: '12,000 a day' });
  await expect.poll(() => said(effort)).toBe(`Steps 12,000 a day${formatNumber(week.steps.value)}of 84,000`);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(link(page, 'Update weight 68.4 kg, 2 days ago')).toBeVisible();
  await shot(page, '05-2-week');
  await sound(page);
});

test('weeks go by under a finger, back to the first one', async ({ page }) => {
  const past = someWeeks(2);
  const who = await makePerson(past);
  await enter(page, who);
  const title = page.locator('#week');
  await expect(title).toHaveText('This week');
  await expect(button(page, 'Later week')).toBeDisabled();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const y = await row(page);

  await swipe(page, [110, y], [290, y]);
  await expect(title).toHaveText('Last week');
  const lastWeek = summariseWeek(history(past), day(-7), EVENING);
  await expect(page.getByText(weekRange(lastWeek.monday))).toBeVisible();
  await expect.poll(() => said(page.getByRole('listitem').filter({ hasText: '8h a night' }))).toContain(`${formatMinutes(lastWeek.sleep.value)}of 56h`);
  // The wrong way and a small nudge both change nothing.
  await swipe(page, [180, y], [215, y], { steps: 30 });
  await expect(title).toHaveText('Last week');
  await swipe(page, [290, y], [110, y]);
  await expect(title).toHaveText('This week');
  await swipe(page, [290, y], [110, y]);
  await expect(title).toHaveText('This week');

  await button(page, 'Earlier week').click();
  await button(page, 'Earlier week').click();
  await expect(title).toHaveText('2 weeks ago');
  await expect(button(page, 'Earlier week')).toBeDisabled();
});

test('a day opens into everything that was logged', async ({ page }) => {
  const seed = {
    firstDay: day(-20),
    checkIns: [perfect(day(-7), { sleepMinutes: 400, fiber: 2, fun: 3 })],
    health: [{ day: day(-8), steps: 4_321, sleepMinutes: 415 }],
  };
  const who = await makePerson(seed);
  await enter(page, who);
  await button(page, 'Earlier week').click();
  const logged = cell(page, day(-7));
  await expect(logged).toHaveAccessibleName(`${longDate(day(-7))}, 3 of 4 stars`);
  await logged.click();
  const panel = page.getByRole('dialog', { name: longDate(day(-7)) });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('listitem').filter({ hasText: 'Sleep' })).toContainText('6h 40m of 8h');
  await expect(panel.getByRole('img', { name: 'No star' })).toHaveCount(1);
  await expect(panel.getByRole('row', { name: 'Fiber 2 of 3 Close' })).toBeVisible();
  await expect(panel.getByRole('row', { name: 'Fun foods 3 of 1 Off target' })).toBeVisible();
  await shot(page, '05-3-day');
  await sound(page);
  await panel.getByRole('button', { name: 'Close' }).click();
  // Home takes taps again at once, while the day is still shrinking.
  await button(page, 'Later week').click({ timeout: 1_500 });
  await expect(page.locator('#week')).toHaveText('This week');

  if (weekday(TODAY) === 0) await button(page, 'Earlier week').click();
  await page.keyboard.press('Escape');
  await cell(page, TODAY).click();
  await expect(page.getByText('Nothing logged yet. This check-in is open until 6 pm tomorrow.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await cell(page, TODAY).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start check-in' }).click();
  await expect(page).toHaveURL(/check-in/);
});

test('a missed day says so quietly, with what the watch saw', async ({ page }) => {
  const missed = day(-1);
  const who = await makePerson({ firstDay: day(-9), health: [{ day: missed, steps: 4_321, sleepMinutes: 415 }] });
  await enter(page, who);
  if (weekday(TODAY) === 0) await button(page, 'Earlier week').click();
  await expect(cell(page, missed)).toHaveAccessibleName(`${longDate(missed)}, nothing logged`);
  await cell(page, missed).click();
  await expect(page.getByText('Nothing was logged this day.')).toBeVisible();
  await expect(page.getByText('Your watch counted 4,321 steps and 6h 55m of sleep.')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button')).toHaveCount(1);
  await shot(page, '05-4-missed');
});

test('new stars fly into the counter', async ({ page }) => {
  const before = [perfect(day(-1)), perfect(day(-2))];
  const who = await makePerson({ firstDay: day(-9), checkIns: before });
  await enter(page, who);
  await expect(link(page, '8 stars so far')).toBeVisible();
  await button(page, 'Start check-in').click();
  await expect(page).toHaveURL(/check-in/);
  await button(page, 'Close').click();
  await expect(button(page, 'Start check-in')).toBeVisible();
  await button(page, 'Start check-in').click();
  await button(page, 'Next').click();
  await button(page, 'Back').click();
  await button(page, 'Close').click();
  await button(page, 'Continue check-in').click();

  await page.getByRole('heading', { name: 'How many hours did you sleep last night?' }).waitFor();
  await button(page, 'Next').click();
  const fill = async (name: string, value: string, go = 'Next') => {
    await page.getByLabel(`${name}, as a number`).fill(value);
    await button(page, go).click();
  };
  const pick = async (label: string) => {
    await page.getByRole('radio', { name: label }).check();
    await button(page, 'Next').click();
  };
  await fill('Steps', '3000');
  await pick('Took a rest day');
  await pick('1-2 hours');
  for (const [name, n] of [['Protein', '3.5'], ['Fiber', '3'], ['Starch', '3.5'], ['Fun foods', '1'], ['Milk or curd', '1']] as const) await fill(name, n);
  await fill('Water', '2', 'Save');
  await expect(page.getByRole('heading', { name: 'Three stars today' })).toBeVisible();
  await page.waitForTimeout(1_000);
  await button(page, 'Continue').click();
  // The dots of the day wait for the stars, and are ordinary dots again once all have landed.
  const dots = cell(page, TODAY).locator('.light-up');
  await expect(dots).toHaveCount(3);
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'e2e/shots/05-5-stars.png' });
  await expect(link(page, '11 stars so far')).toBeVisible();
  await expect(link(page, '11 stars so far')).toContainText('11');
  await expect(dots).toHaveCount(0);
  await expect(cell(page, TODAY)).toHaveAccessibleName(`${longDate(TODAY)}, 3 of 4 stars`);
  await expect(button(page, 'Check-in complete')).toBeVisible();
  await expect(page.getByText('Tap to see it. The next one opens at 6 pm tomorrow')).toBeVisible();
  await shot(page, '05-6-done');
  // A reload shows the same Home, without the flight.
  await page.reload();
  await expect(link(page, '11 stars so far')).toBeVisible();
  expect(await page.evaluate(() => window.history.state?.usr ?? null)).toBeNull();
  await button(page, 'Check-in complete').click();
  await expect(page.getByRole('heading', { name: 'Your answers' })).toBeVisible();
});

test('the very first day', async ({ page }) => {
  const at = last(9);
  const who = await makePerson({ firstDay: toDay(at), profile: { goal_weight_kg: null, start_weight_kg: null } });
  await enter(page, who, '/', at);
  await expect(page.getByRole('heading', { level: 1, name: 'Good morning, Asha' })).toBeVisible();
  await expect(button(page, 'Start check-in')).toBeDisabled();
  await expect(page.getByText('Your first check-in opens at 6 pm')).toBeVisible();
  await expect(page.getByText('Nothing yet')).toHaveCount(3);
  await expect(link(page, 'Time to weigh in No weight yet')).toBeVisible();
  await shot(page, '05-7-first');
  await sound(page);
});

test('a weigh-in, once a week', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-20), weights: [{ day: day(-14), kg: 70 }, { day: day(-7), kg: 67.2 }] });
  await enter(page, who);
  await link(page, 'Time to weigh in 67.2 kg, 7 days ago').click();
  await expect(page.getByRole('heading', { name: 'What do you weigh today?' })).toBeVisible();
  await expect(page.getByText('The same as 7 days ago. 0.7 kg to the next stop, 66.5 kg.')).toBeVisible();
  await button(page, 'Less weight').click();
  await expect(page.getByText('0.1 kg less than 7 days ago.')).toBeVisible();
  await page.getByLabel('Weight in kg').fill('66.4');
  await expect(page.getByText('0.8 kg less than 7 days ago. 3.4 kg to your goal, 63.0 kg.')).toBeVisible();
  await shot(page, '05-8-weigh-in');
  await sound(page);
  await button(page, 'Save').click();
  await expect(button(page, 'Saved')).toBeVisible();
  await expect(link(page, 'Update weight 66.4 kg, today')).toBeVisible();
  const weights = await sql('select day, kg from public.weights where user_id = $1 order by day', [who.id]);
  expect(weights.at(-1)).toEqual({ day: TODAY, kg: 66.4 });
});

test('pulling down brings in what is new', async ({ page, context }) => {
  const who = await makePerson({ firstDay: day(-3), health: [{ day: TODAY, steps: 8_120, sleepMinutes: null }], weights: [{ day: TODAY, kg: 68 }] });
  await enter(page, who);
  await expect(link(page, /^Steps of 12,000 8,120$/)).toBeVisible();
  await sql('update public.health_days set steps = 8557 where user_id = $1', [who.id]);
  const lift = await swipe(page, [200, 160], [200, 340], { lift: false });
  await page.screenshot({ path: 'e2e/shots/05-9-pull.png' });
  await lift();
  await expect(link(page, /^Steps of 12,000 8,557$/)).toBeVisible();
  const rest = () => expect(page.getByText('Refreshing')).toHaveCount(0);
  await rest();
  // Down a little and back again is not a pull.
  await swipe(page, [200, 160], [200, 200]);

  await context.setOffline(true);
  await swipe(page, [200, 160], [200, 340]);
  await expect(page.getByText('No connection. This is what the phone remembers.')).toBeVisible({ timeout: 15_000 });
  await expect(link(page, /^Steps of 12,000 8,557$/)).toBeVisible();
  await rest();
  await context.setOffline(false);
  await swipe(page, [200, 200], [200, 380]);
  await expect(page.getByText('No connection. This is what the phone remembers.')).toHaveCount(0, { timeout: 15_000 });
});

test('loading, and a first start without internet', async ({ page, context }) => {
  const who = await makePerson({ firstDay: day(-3) });
  let slow = true;
  await page.route(API, async (route) => {
    if (slow) await new Promise((r) => setTimeout(r, 1_500));
    await route.continue().catch(() => {});
  });
  await enter(page, who);
  await expect(page.getByRole('main', { name: 'Loading' })).toBeVisible();
  await page.screenshot({ path: 'e2e/shots/05-loading.png' });
  await expect(page.getByRole('heading', { level: 1, name: 'Good evening, Asha' })).toBeVisible();

  slow = false;
  await page.evaluate((id) => localStorage.removeItem(`sbm.me.${id}`), who.id);
  await page.route(API, (route) => route.abort('internetdisconnected'));
  await context.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'We could not load your days' })).toBeVisible();
  await page.unroute(API);
  await button(page, 'Try again').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Good evening, Asha' })).toBeVisible();
});

test('the tab bar', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await enter(page, who);
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [name, path] of [['Food', '/food'], ['Stats', '/stats'], ['Profile', '/profile'], ['Home', '/']] as const) {
    await nav.getByRole('link', { name }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[aria-current]')).toHaveCount(1);
    // The white circle ends up exactly behind the icon.
    const middle = async (of: Locator) => (await of.boundingBox().then((b) => [b!.x + b!.width / 2, b!.y + b!.height / 2])).map(Math.round);
    await expect.poll(() => middle(nav.locator('.slide > span'))).toEqual(await middle(nav.getByRole('link', { name }).locator('svg')));
  }
  await link(page, 'Your profile').click();
  await expect(page).toHaveURL(/profile$/);
});

test('pages and weeks come in from the side they lie on', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-20), weights: [{ day: day(-9), kg: 68 }] });
  await enter(page, who);
  const came = await noteArrivals(page);
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Stats' }).click();
  await expect.poll(came).toEqual([32]);
  await nav.getByRole('link', { name: 'Food' }).click();
  await expect.poll(came).toEqual([-32]);
  await nav.getByRole('link', { name: 'Profile' }).click();
  await expect.poll(came).toEqual([32]);
  await link(page, /^Goals/).click();
  await expect.poll(came).toEqual([32]);
  await button(page, 'Back').click();
  await expect.poll(came).toEqual([-32]);
  await nav.getByRole('link', { name: 'Home' }).click();
  await expect.poll(came).toEqual([-32]);
  await button(page, 'Earlier week').click();
  await expect.poll(came).toEqual([-20]);
  await button(page, 'Later week').click();
  await expect.poll(came).toEqual([20]);
  await link(page, /weigh in/).click();
  await expect.poll(came).toEqual([32]);
  await button(page, 'Close').click();
  await expect.poll(came).toEqual([-32]);
  // The check-in grows out of its button instead.
  await button(page, 'Start check-in').click();
  await expect(page).toHaveURL(/check-in/);
  await button(page, 'Close').click();
  await expect(button(page, 'Start check-in')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await came()).toEqual([]);
});

test('with the largest text on a narrow phone, and with motion switched off', async ({ page }) => {
  const past = someWeeks(3);
  const who = await makePerson({ ...past, health: [...past.health, { day: TODAY, steps: 12_480, sleepMinutes: 455 }] });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who);
  await largeText(page);
  await shot(page, '05-large-1');
  await sound(page);
  await page.locator('#week').scrollIntoViewIfNeeded();
  await cell(page, TODAY).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 300));
  await shot(page, '05-large-2');
  await button(page, 'Earlier week').click();
  await page.getByRole('button', { name: /of 4 stars$/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, '05-large-3');
  await sound(page);
  await page.keyboard.press('Escape');
  await page.goto('/weigh-in');
  await largeText(page);
  await shot(page, '05-large-4');
  await sound(page);
});
