import { AxeBuilder } from '@axe-core/playwright';
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { fromCheckIn, fromHealth, fromWeight } from '../src/data/rows';
import { addDays, toDay, type Day } from '../src/domain/day';
import { perfect } from '../src/domain/testing';
import type { CheckIn, HealthDay, Weight } from '../src/domain/types';
import { admin, client, newEmail, PASSWORD, type Local } from '../supabase/tests/local';

const local: Local = JSON.parse(process.env.SBM_LOCAL ?? '{}');
export const db = admin(local);
/** Everything the app asks of the database. */
export const API = `${local.url}/**`;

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
  profile?: Record<string, unknown>;
  targets?: Record<string, unknown>;
}

export interface Account {
  id: string;
  email: string;
}

const must = <T extends { error: unknown }>(r: T): T => {
  if (r.error) throw r.error;
  return r;
};

/** Makes someone who has already joined and finished the first setup. */
export async function makePerson(seed: Seed = {}): Promise<Account> {
  const email = newEmail('asha');
  const { data } = must(await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true }));
  const id = data.user!.id;
  must(
    await db.from('profiles').insert({
      id,
      display_name: 'Asha',
      first_day: seed.firstDay ?? TODAY,
      onboarded_at: EVENING.toISOString(),
      height_cm: 165,
      start_weight_kg: 70,
      goal_weight_kg: 63,
      ...seed.profile,
    }),
  );
  must(await db.from('targets').insert({ user_id: id, ...seed.targets }));
  if (seed.checkIns?.length) must(await db.from('checkins').insert(seed.checkIns.map((c) => fromCheckIn(id, c))));
  if (seed.health?.length) must(await db.from('health_days').insert(seed.health.map((h) => fromHealth(id, h))));
  if (seed.weights?.length) must(await db.from('weights').insert(seed.weights.map((w) => fromWeight(id, w))));
  return { id, email };
}

/** Opens the app as this person, without going through the sign-in screen again. */
export async function enter(page: Page, who: Account, path = '/', at: Date | 'real time' = EVENING) {
  const { data, error } = await client(local).auth.signInWithPassword({ email: who.email, password: PASSWORD });
  if (error) throw error;
  if (at !== 'real time') await page.clock.setFixedTime(at);
  await page.addInitScript(
    ([session, person]) => {
      if (localStorage.getItem('sbm.test')) return;
      localStorage.setItem('sbm.test', '1');
      localStorage.setItem('CapacitorStorage.sb-127-auth-token', session!);
      localStorage.setItem('sbm.person', person!);
    },
    [JSON.stringify(data.session), JSON.stringify({ id: who.id, email: who.email })],
  );
  await page.goto(path);
}

/** Seven weeks of believable answers, the same every run. */
export function someWeeks(weeks = 7): { checkIns: CheckIn[]; health: HealthDay[]; firstDay: Day } {
  const days = weeks * 7;
  const wave = (i: number, speed: number, shift: number) => Math.sin(i * speed + shift);
  const half = (n: number) => Math.max(0, Math.round(n * 2) / 2);
  const checkIns: CheckIn[] = [];
  const health: HealthDay[] = [];
  for (let i = days; i >= 1; i--) {
    const d = day(-i);
    const steps = Math.round(10_800 + wave(i, 1.7, 0.4) * 2_900 + (days - i) * 25);
    const sleepMinutes = Math.round(445 + wave(i, 1.1, 2) * 55);
    health.push({ day: d, steps, sleepMinutes });
    if (i % 11 === 5) continue; // A day now and then without a check-in.
    const moved = [0, 2, 3, 5].includes(i % 7);
    checkIns.push(
      perfect(d, {
        steps,
        sleepMinutes,
        sleepSource: 'watch',
        stepsSource: 'watch',
        exercise: moved ? 'done' : i % 7 === 4 ? 'missed' : 'rest',
        exerciseType: moved ? (i % 2 ? 'cardio' : 'strength') : null,
        intensity: moved ? 'moderate' : null,
        hunger: i % 5 === 0 ? 'medium' : 'short',
        protein: half(3.1 + wave(i, 0.9, 0) * 0.9),
        fiber: half(2.7 + wave(i, 1.3, 1) * 0.9),
        starch: half(3.7 + wave(i, 0.7, 3) * 0.9),
        fun: half(1.1 + wave(i, 1.9, 1) * 0.9),
        milk: half(1 + wave(i, 1.2, 2) * 0.5),
        water: Math.round((2.05 + wave(i, 1.4, 0) * 0.5) * 4) / 4,
      }),
    );
  }
  return { checkIns, health, firstDay: day(-days) };
}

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
