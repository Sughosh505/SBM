import type { Locator, Page } from '@playwright/test';
import { addDays, weekday, weekStart } from '../src/domain/day';
import { formatNumber, longDate, shortDate, weekRange } from '../src/domain/format';
import { buildHistory } from '../src/domain/history';
import { longTrend, TRENDS, weekTrend } from '../src/domain/stats';
import { perfect } from '../src/domain/testing';
import { averageText, TREND_NAME } from '../src/domain/trendText';
import { DEFAULT_TARGETS } from '../src/domain/types';
import { day, enter, expect, largeText, makePerson, noteArrivals, said, shot, someWeeks, sound, swipe, test, TODAY } from './support';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
async function pick(page: Page, name: string) {
  const choice = page.getByRole('radio', { name, exact: true });
  await choice.click();
  await expect(choice).toBeChecked();
}
/** What a chart says about each day or week, without looking at the picture. */
const rows = async (of: Locator) => (await of.getByRole('row').all()).reduce(async (all, r) => [...(await all), await said(r)], Promise.resolve([] as string[]));
/** The bars of a chart from left to right: whether each reached its target, where its top is and how high it stands. */
const bars = (of: Locator) =>
  of.locator('[data-bar]').evaluateAll((all) =>
    all.map((el) => {
      const { top } = el.getBoundingClientRect();
      return { reached: el.getAttribute('data-bar') === 'reached', top, height: el.parentElement!.getBoundingClientRect().bottom - top };
    }),
  );
/** The target lines of a chart from left to right: how high each is, and how many days it covers. */
const lines = (of: Locator) => of.locator('[data-line]').evaluateAll((all) => all.map((el) => ({ top: el.getBoundingClientRect().top, days: Number(el.getAttribute('data-line')) })));
/** Standing, and not waiting below the ground to be reached. */
const stands = async (of: Locator) => (await bars(of))[0]!.height > 2;

/** The Monday of last week, a week that is over whatever day the tests run. */
const MON = addDays(weekStart(TODAY), -7);
const on = (n: number) => addDays(MON, n);

test('every question has a chart, and Home leads to it', async ({ page }) => {
  const past = someWeeks(7);
  const who = await makePerson({ ...past, health: [...past.health, { day: TODAY, steps: 9_481, sleepMinutes: 430 }] });
  await enter(page, who);
  await link(page, 'Stats').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Stats' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(TRENDS.map((id) => TREND_NAME[id]));
  await expect(page.locator('#shown')).toHaveText('This week');
  await button(page, 'Earlier week').click();
  await expect(page.locator('#shown')).toHaveText('Last week');

  const h = buildHistory({ ...past, targets: DEFAULT_TARGETS });
  for (const id of TRENDS) {
    const t = weekTrend(h, id, MON, TODAY);
    const { text } = averageText(id, t.summary!);
    await expect(card(page, TREND_NAME[id])).toContainText(text);
    expect(await rows(card(page, TREND_NAME[id]))).toHaveLength(7);
  }
  await shot(page, '07-1-effort');
  await sound(page);
  for (const id of TRENDS) await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  await shot(page, '07-2-effort-all', true);

  await page.evaluate(() => window.scrollTo(0, 0));
  await link(page, 'Home').click();
  await link(page, /^Exercise /).click();
  await expect(page).toHaveURL('/stats#exercise');
  await expect(card(page, 'Exercise')).toBeInViewport();
  // The weeks stay in reach, and do not cover the chart that was asked for.
  const bar = (await page.locator('#shown').boundingBox())!;
  await expect.poll(async () => (await card(page, 'Exercise').boundingBox())!.y).toBeGreaterThan(bar.y + bar.height);
});

test('a day without an answer is a hole, and the watch fills in what it knows', async ({ page }) => {
  const who = await makePerson({
    firstDay: day(-40),
    checkIns: [
      perfect(on(0), { protein: 2, sleepMinutes: 420, water: 1.75 }),
      perfect(on(1), { protein: 4, sleepMinutes: 390, exercise: 'rest', exerciseType: null, intensity: null }),
      perfect(on(3), { protein: 3, sleepMinutes: 480, intensity: 'hard', exerciseType: 'cardio' }),
      perfect(on(5), { exercise: 'missed', exerciseType: null, intensity: null }),
    ],
    health: [{ day: on(2), steps: 20_000, sleepMinutes: null }],
  });
  await enter(page, who, '/stats');
  await expect(page.getByText('Nothing logged yet this week')).toBeVisible();
  await shot(page, '07-3-empty-week');
  await button(page, 'Earlier week').click();

  const protein = card(page, 'Protein');
  expect(await rows(protein)).toEqual([
    `${longDate(on(0))}2 servings, off target`,
    `${longDate(on(1))}4 servings, on target`,
    `${longDate(on(2))}nothing logged`,
    `${longDate(on(3))}3 servings, close`,
    `${longDate(on(4))}nothing logged`,
    `${longDate(on(5))}3.5 servings, on target`,
    `${longDate(on(6))}nothing logged`,
  ]);
  // (2 + 4 + 3 + 3.5) / 4, and not divided by seven.
  await expect(protein).toContainText('3.1');
  await expect(protein).toContainText('Average of 4 days');
  await expect(protein).toContainText('On target 2 of 4 days');
  // Four answers, four bars, and those on target end between the two lines.
  await protein.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  expect((await bars(protein)).map((b) => b.reached)).toEqual([false, true, false, true]);
  const [low, high] = await lines(protein);
  for (const b of await bars(protein)) expect(b.top <= low!.top + 1 && b.top >= high!.top - 1).toBe(b.reached);
  await expect(protein).toContainText('On target: 3.5 to 5 servings. Bars that end between the two lines are on target.');

  const steps = card(page, 'Steps');
  await expect(steps).toContainText('13,600');
  await expect(steps).toContainText('Average of 5 days');
  await expect(steps).toContainText('4 stars from 4 check-ins');
  expect((await rows(steps))[2]).toBe(`${longDate(on(2))}20,000, from the watch`);
  // Five bars, one of them thanks to the watch.
  expect(await bars(steps)).toHaveLength(5);

  const exercise = card(page, 'Exercise');
  await expect(exercise).toContainText('Out of 4 logged, goal 4 a week');
  await expect(exercise).toContainText('3 stars from 4 check-ins');
  await expect(exercise).toContainText('Strength 1, endurance 1.');
  expect((await rows(exercise)).slice(0, 4)).toEqual([
    `${longDate(on(0))}Strength, moderate intensity, star`,
    `${longDate(on(1))}Rest day, star`,
    `${longDate(on(2))}nothing logged`,
    `${longDate(on(3))}Endurance, high intensity, star`,
  ]);
  await exercise.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  await shot(page, '07-4-holes', true);
  await sound(page);
});

test('a goal that changed midweek shows on its day', async ({ page }) => {
  const now = { ...DEFAULT_TARGETS, steps: 6_000 };
  const who = await makePerson({
    firstDay: MON,
    targets: { steps: 6_000 },
    checkIns: [0, 1, 2, 3, 4, 5, 6].map((n) => perfect(on(n), { steps: 7_000, ...(n > 3 && { targets: now }) })),
  });
  await enter(page, who, '/stats');
  await button(page, 'Earlier week').click();
  const steps = card(page, 'Steps');
  expect((await rows(steps)).map((r) => r.split(', ').at(-1))).toEqual(['no star', 'no star', 'no star', 'no star', 'star', 'star', 'star']);
  await expect(steps).toContainText('3 stars from 7 check-ins');
  await expect(steps).toContainText('A star for 5,700 steps or more. Bars that reach the line are on target. Your goal changed along the way, so the line moves too.');
  await expect(card(page, 'Sleep')).not.toContainText('Your goal changed');
  await steps.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  const [before, after] = await lines(steps);
  expect([before!.days, after!.days]).toEqual([4, 3]);
  expect(after!.top).toBeGreaterThan(before!.top + 10);
  expect((await bars(steps)).map((b, i) => b.top <= (i < 4 ? before : after)!.top)).toEqual([false, false, false, false, true, true, true]);
  await shot(page, '07-5-goal');
});

test('a finger along the bars reads any day', async ({ page }) => {
  const checkIns = [0, 1, 2, 4, 5, 6].map((n) => perfect(on(n), { sleepMinutes: 400 + n * 10, steps: 9_000 + n }));
  const who = await makePerson({ firstDay: MON, checkIns });
  await enter(page, who, '/stats');
  await button(page, 'Earlier week').click();
  const sleep = card(page, 'Sleep');
  await sleep.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  const slider = sleep.getByRole('slider', { name: 'Sleep, day by day' });
  await expect(slider).toHaveAttribute('aria-valuetext', '7h 10m Average of 6 days');
  const box = (await slider.boundingBox())!;
  expect(box.height).toBeGreaterThan(48);
  const x = (n: number) => box.x + ((n + 0.5) * box.width) / 7;
  const y = box.y + 60;

  await swipe(page, [x(0), y], [x(4), y]);
  await expect(slider).toHaveAttribute('aria-valuetext', `7h 20m ${dayName(4)}, star`);
  await shot(page, '07-6-reading');
  await sound(page);
  // A tap goes straight to a day, also to one that is not known, and a second one lets go.
  await page.touchscreen.tap(x(3), y);
  await expect(slider).toHaveAttribute('aria-valuetext', `${dayName(3)}, nothing logged`);
  await page.touchscreen.tap(x(3), y);
  await expect(sleep).toContainText('Average of 6 days');
  // Scrolling the page with a finger on the chart reads nothing.
  await swipe(page, [x(2), y], [x(2), y - 60]);
  await expect(sleep).toContainText('Average of 6 days');

  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(sleep).toContainText(`${dayName(0)}, no star`);
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await expect(sleep).toContainText(`${dayName(5)}, star`);
  // Only one chart is read at a time.
  await card(page, 'Steps').getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect(card(page, 'Steps')).toContainText('9,000');
  await expect(sleep).toContainText('Average of 6 days');
  await page.keyboard.press('Escape');
  await expect(card(page, 'Steps')).toContainText('Average of 6 days');
});
const dayName = (n: number) => `${'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[n]} ${shortDate(on(n))}`;

test('the bars move into the next week, and grow only once', async ({ page }) => {
  const checkIns = [...Array(14).keys()].map((n) => perfect(on(n - 7), { sleepMinutes: n < 7 ? 300 : 600 }));
  const who = await makePerson({ firstDay: on(-7), checkIns });
  await enter(page, who, '/stats');
  await button(page, 'Earlier week').click();
  const water = card(page, 'Water');
  // Far below the fold it still waits to be reached.
  expect(await stands(water)).toBe(false);
  await water.scrollIntoViewIfNeeded();
  await expect.poll(() => stands(water)).toBe(true);

  const sleep = card(page, 'Sleep');
  await sleep.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  const height = async () => (await bars(sleep))[0]!.height;
  const high = await height();
  await page.evaluate(() => {
    const bar = document.querySelector('#sleep [data-bar]')!;
    const seen = new Set<number>();
    const look = () => {
      seen.add(Math.round(bar.getBoundingClientRect().top));
      requestAnimationFrame(look);
    };
    look();
    Object.assign(window, { seen });
  });
  await button(page, 'Earlier week').click();
  await expect(sleep).toContainText('5h');
  await expect.poll(height).toBeLessThan(high - 20);
  expect(await page.evaluate(() => (window as unknown as { seen: Set<number> }).seen.size)).toBeGreaterThan(4);
  await expect(button(page, 'Earlier week')).toBeDisabled();
  await expect(page.locator('#shown')).toHaveText('2 weeks ago');
  await expect(page.getByText(weekRange(on(-7)))).toBeVisible();

  await link(page, 'Food').click();
  // Two taps faster than a page never leave Stats, which then keeps its week.
  await expect(page.getByRole('heading', { level: 1, name: 'Stats' })).toHaveCount(0);
  await link(page, 'Stats').click();
  await button(page, 'Earlier week').click();
  // Seen before, so it is there without being reached again.
  await expect.poll(() => stands(water)).toBe(true);
  await expect(water).not.toBeInViewport();
});

test('eight weeks at a time', async ({ page }) => {
  const past = someWeeks(12);
  const who = await makePerson(past);
  await enter(page, who, '/stats');
  await pick(page, '8 weeks');
  await expect(page.locator('#shown')).toHaveText('Last 8 weeks');
  const h = buildHistory({ ...past, targets: DEFAULT_TARGETS });
  const steps = longTrend(h, 'steps', TODAY, TODAY);
  const mine = card(page, 'Steps');
  await expect(mine).toContainText(formatNumber(Math.round(steps.summary!)));
  await expect(mine).toContainText(`On target ${steps.hits} of ${steps.of} weeks`);
  expect(await rows(mine)).toHaveLength(8);
  await expect(card(page, 'Exercise')).toContainText('Goal: 4 days a week.');
  await shot(page, '07-7-long');
  for (const id of TRENDS) await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  await shot(page, '07-8-long-all', true);
  await sound(page);
  await mine.getByRole('slider', { name: 'Steps, week by week' }).focus();
  await page.keyboard.press('Home');
  await expect(mine).toContainText(`${shortDate(steps.points[0]!.day)} to `);

  await button(page, 'Earlier weeks').click();
  await expect(page.locator('#shown')).toHaveText('8 weeks earlier');
  await expect(button(page, 'Earlier weeks')).toBeDisabled();
  // Going back to single weeks opens the one the eight ended with.
  await pick(page, 'Week');
  await expect(page.locator('#shown')).toHaveText('8 weeks ago');
});

test('weight, BMI and badges', async ({ page }) => {
  const checkIns = [...Array(7).keys()].map((n) => perfect(on(n), { steps: 11_800 }));
  const who = await makePerson({
    firstDay: day(-60),
    checkIns,
    weights: [[-56, 70], [-42, 69.1], [-35, 69.4], [-21, 68], [-2, 67.2]].map(([n, kg]) => ({ day: day(n!), kg: kg! })),
  });
  await enter(page, who);
  await link(page, '28 stars so far').click();
  await expect(page).toHaveURL('/stats?view=progress');
  await expect(page.getByRole('radio', { name: 'Progress' })).toBeChecked();
  const weight = card(page, 'Weight');
  await expect(weight).toContainText('67.2 kg2 days ago');
  await expect(weight).toContainText('2.8 kg less than at the start, 70.0 kg.');
  await expect(weight).toContainText('0.7 kg to the next stop, 66.5 kg.');
  const bmi = card(page, 'BMI');
  await expect(bmi).toContainText('For 165 cm and 67.2 kg');
  await expect(bmi).toContainText('24.7Normal');
  await expect(bmi).toContainText('On the heavier side of normal, 0.7 kg below where it ends.');
  await expect(bmi.getByRole('listitem')).toHaveCount(5);
  await expect(bmi.locator('[aria-current]')).toHaveText('Normal50.3 to 67.9 kgBMI 18.5 to 24.9');
  await page.waitForTimeout(2_200);
  await shot(page, '07-9-progress');
  await sound(page);

  await bmi.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  await shot(page, '07-15-bmi');

  const chart = card(page, 'Weigh-ins');
  expect(await bars(chart)).toHaveLength(5);
  await expect(chart.getByRole('row')).toHaveCount(5);
  await chart.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect(chart).toContainText('70.0');
  await expect(chart).toContainText(shortDate(day(-56)));

  const badges = card(page, 'Badges');
  await expect(badges).toContainText('5 of 8 earned');
  const badge = (name: string) => badges.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(badge('7 in a row')).toContainText('New');
  await expect(badge('30 in a row')).toContainText('7 of 30');
  await expect(badge('Week of walking')).toContainText('98%');
  await expect(badge('100 stars')).toContainText('28 of 100');
  await badge('100 stars').scrollIntoViewIfNeeded();
  await page.waitForTimeout(3_000);
  await shot(page, '07-10-progress-all', true);
  await sound(page);

  await pick(page, 'Effort');
  await expect(page).toHaveURL('/stats');
  await pick(page, 'Progress');
  await expect(badge('7 in a row')).toContainText('Earned');
});

test('BMI on either side of normal, and without a height', async ({ page, baseURL }) => {
  for (const [kg, name, side] of [
    [48, 'Underweight', 'Below the normal range. It begins 2.3 kg higher, at 50.3 kg.'],
    [84, 'Obese', 'Above the normal range. It ends 16.1 kg lower, at 67.9 kg.'],
  ] as const) {
    const other = await page.context().browser()!.newPage({ baseURL });
    await enter(other, await makePerson({ weights: [{ day: TODAY, kg }] }), '/stats?view=progress');
    await expect(card(other, 'BMI')).toContainText(side);
    await expect(card(other, 'BMI').locator('[aria-current]')).toContainText(name);
    await other.waitForTimeout(1_200);
    await card(other, 'BMI').screenshot({ path: `e2e/shots/07-16-${kg}.png` });
    await other.close();
  }
  await enter(page, await makePerson({ weights: [{ day: TODAY, kg: 70 }], profile: { height_cm: null } }), '/stats?view=progress');
  await expect(card(page, 'BMI')).toContainText('Add your height');
  await link(page, 'Add your height').click();
  await expect(page).toHaveURL('/profile');
});

test('Effort and Progress slide the way the pill goes', async ({ page }) => {
  const who = await makePerson({ firstDay: on(0), checkIns: [perfect(on(1))] });
  await enter(page, who, '/stats');
  const came = await noteArrivals(page);
  await pick(page, 'Progress');
  await expect.poll(came).toEqual([32]);
  await pick(page, 'Effort');
  await expect.poll(came).toEqual([-32]);
  // The white pill covers the whole of what is chosen, whatever its words.
  for (const name of ['Progress', 'Effort']) {
    await pick(page, name);
    const chosen = page.getByRole('radio', { name });
    const box = async (of: Locator) => Object.values((await of.boundingBox())!).map(Math.round);
    await expect.poll(() => box(page.getByRole('group', { name: 'What to show' }).locator('.slide'))).toEqual(await box(chosen));
  }
});

test('someone who is new', async ({ page }) => {
  const who = await makePerson({ profile: { start_weight_kg: null, goal_weight_kg: null, height_cm: null } });
  await enter(page, who, '/stats');
  await expect(page.getByText('Your charts start with your first check-in')).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
  await shot(page, '07-11-new');
  await sound(page);
  await pick(page, 'Progress');
  await expect(card(page, 'No weight yet')).toBeVisible();
  await expect(card(page, 'BMI')).toHaveCount(0);
  await expect(card(page, 'Badges')).toContainText('0 of 8 earned');
  await shot(page, '07-12-new-progress');
  await sound(page);
  await link(page, 'Weigh in').click();
  await expect(page).toHaveURL('/weigh-in');
});

test('one check-in and one weight', async ({ page }) => {
  const who = await makePerson({ checkIns: [perfect(TODAY, { water: 1.75 })], weights: [{ day: TODAY, kg: 68.4 }], profile: { start_weight_kg: null, goal_weight_kg: null } });
  await enter(page, who, '/stats');
  const water = card(page, 'Water');
  await expect(water).toContainText('Average of 1 day');
  await expect(water).toContainText('On target 0 of 1 day');
  await expect(water).not.toContainText('than the week before');
  expect((await bars(water)).map((b) => b.reached)).toEqual([false]);
  expect((await rows(water))[weekday(TODAY)]).toBe(`${longDate(TODAY)}1.75 litres, close`);
  await expect(button(page, 'Earlier week')).toBeDisabled();
  await page.waitForTimeout(1_500);
  await shot(page, '07-13-one');
  await sound(page);
  await pick(page, 'Progress');
  await expect(card(page, 'Weight')).toContainText('The same as at the start.');
  await expect(link(page, 'Set a goal weight')).toBeVisible();
  await expect(card(page, 'Weigh-ins')).toContainText('The next one stands beside it.');
  await page.waitForTimeout(1_500);
  await shot(page, '07-14-one-weight');
  await sound(page);
});

test('with the largest text on a narrow phone, and with motion switched off', async ({ page }) => {
  const past = someWeeks(9);
  const who = await makePerson({ ...past, weights: [{ day: day(-30), kg: 70 }, { day: day(-3), kg: 66.1 }] });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, who, '/stats');
  await largeText(page);
  await button(page, 'Earlier week').click();
  // Without motion everything is there at once, also below the fold.
  expect(await stands(card(page, 'Water'))).toBe(true);
  await shot(page, '07-large-1');
  await sound(page);
  await card(page, 'Exercise').getByRole('slider').focus();
  await page.keyboard.press('Home');
  await shot(page, '07-large-2', true);
  await pick(page, '8 weeks');
  await shot(page, '07-large-3', true);
  await sound(page);
  await pick(page, 'Progress');
  await shot(page, '07-large-4', true);
  await sound(page);
});
