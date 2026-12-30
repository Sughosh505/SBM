import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { fromCheckIn, fromHealth, fromMeal, fromWeight } from '../src/data/rows';
import { addDays, toDay, type Day } from '../src/domain/day';
import { someWeeks as examples } from '../src/domain/examples';
import type { CheckIn, HealthDay, Meal, Weight } from '../src/domain/types';
import { change, newPerson, put, type Someone } from '../server/tests/local';

export { change, newEmail, PASSWORD, sql } from '../server/tests/local';
/** Everything the app asks the server. */
export const API = '**/api/**';

/** The last time it was this hour. In the past, so a session made now is still good then. */
export function last(hour: number, minute = 0): Date {
  const t = new Date();
  t.setHours(hour, minute, 0, 0);
  if (t.getTime() > Date.now()) t.setDate(t.getDate() - 1);
  return t;
}

export const EVENING = last(20);
export const TODAY: Day = toDay(EVENING);
export const day = (n: number): Day => addDays(TODAY, n);

export interface Seed {
  firstDay?: Day;
  checkIns?: CheckIn[];
  health?: HealthDay[];
  weights?: Weight[];
  meals?: Meal[];
  profile?: Record<string, unknown>;
  targets?: Record<string, unknown>;
}

/** Makes someone who has already joined and finished the first setup. */
export async function makePerson(seed: Seed = {}): Promise<Someone> {
  const who = await newPerson('Asha');
  await change('profiles', who.id, {
    first_day: seed.firstDay ?? TODAY,
    onboarded_at: EVENING.toISOString(),
    height_cm: 165,
    start_weight_kg: 70,
    goal_weight_kg: 63,
    ...seed.profile,
  });
  if (seed.targets) await change('targets', who.id, seed.targets);
  const theirs = (rows: Record<string, unknown>[] = []) => rows.map((r) => ({ user_id: who.id, ...r }));
  if (seed.checkIns?.length) await put('checkins', theirs(seed.checkIns.map(fromCheckIn)));
  if (seed.health?.length) await put('health_days', theirs(seed.health.map(fromHealth)));
  if (seed.weights?.length) await put('weights', theirs(seed.weights.map(fromWeight)));
  if (seed.meals?.length) await put('meals', theirs(seed.meals.map(fromMeal)));
  return who;
}

/** Opens the app as this person, without going through the sign-in screen again. */
export async function enter(page: Page, who: Someone, path = '/', at: Date | 'real time' = EVENING) {
  if (at !== 'real time') await page.clock.setFixedTime(at);
  await page.addInitScript(
    ([session, person]) => {
      if (localStorage.getItem('sbm.test')) return;
      localStorage.setItem('sbm.test', '1');
      localStorage.setItem('CapacitorStorage.sbm.session', session!);
      localStorage.setItem('sbm.person', person!);
    },
    [JSON.stringify(who), JSON.stringify({ id: who.id, email: who.email })],
  );
  await page.goto(path);
}

/** Seven weeks of believable answers, the same every run. */
export const someWeeks = (weeks = 7) => {
  const { checkIns, health, firstDay } = examples(TODAY, weeks);
  return { checkIns, health, firstDay };
};

/** Saves a picture to look at, once things have stopped moving. Never committed. */
export async function shot(page: Page, name: string, fullPage = false) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `e2e/shots/${name}.png`, fullPage });
}

/** Nothing sticks out sideways, and the accessibility rules pass. */
export async function sound(page: Page) {
  const wide = () => page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    const out = [...document.querySelectorAll('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || (r.right <= limit + 1 && r.left >= -1)) return false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== 'visible') return false;
        }
        return !el.closest('.sr-only');
      })
      .map((el) => el.outerHTML.slice(0, 140));
    return out.slice(0, 3);
  });
  // Asked again until any slide has finished.
  await expect.poll(wide, { message: 'nothing wider than the screen' }).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 140)).join(' | ')}`)).toEqual([]);
}

/** Notes from which side pages and headings slide in from now on: 32 from the right, -20 from the left. */
export async function noteArrivals(page: Page) {
  await page.evaluate(() => {
    const sides: number[] = [];
    Object.assign(window, { sides });
    document.addEventListener('transitionrun', (e) => {
      const el = e.target as HTMLElement;
      if (e.propertyName === 'transform' && el.matches('.arrive')) sides.push(parseFloat(getComputedStyle(el).getPropertyValue('--x0')));
    });
  });
  /** What came in since this was last asked. */
  return () => page.evaluate(() => (window as unknown as { sides: number[] }).sides.splice(0));
}

/** What a screen reader finds in here, without the parts that are only for the eye. */
export const said = (part: Locator) =>
  part.evaluate((el) => {
    const copy = el.cloneNode(true) as HTMLElement;
    for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
    return copy.textContent!.replace(/\s+/g, ' ').trim();
  });

/** The phone set to the largest text, on a narrow screen. */
export async function largeText(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addStyleTag({ content: 'html{font-size:20.8px}' });
}

/** A finger that is put down, moved and lifted, as the phone reports it. */
export async function swipe(page: Page, from: [number, number], to: [number, number], { steps = 12, lift = true } = {}) {
  const phone = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    phone.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await send('touchStart', ...from);
  for (let i = 1; i <= steps; i++) {
    await send('touchMove', from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
    await page.waitForTimeout(10);
  }
  if (lift) await send('touchEnd');
  return () => send('touchEnd');
}

export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text());
      });
      await use(errors);
      expect(errors, 'no errors in the console').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
