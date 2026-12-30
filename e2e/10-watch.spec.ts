import type { Page } from '@playwright/test';
import { at } from '../src/domain/day';
import { perfect } from '../src/domain/testing';
import { change, day, enter, EVENING, expect, largeText, makePerson, said, shot, sound, sql, test, TODAY } from './support';
import { comeBack, onPhone, phoneOf } from './phone';

const night = (d: string, from: [number, number], to: [number, number]) => {
  const [y, m, n] = d.split('-').map(Number) as [number, number, number];
  return { start: new Date(y, m - 1, n - 1, ...from).getTime(), end: at(d, ...to).getTime() };
};
const DATA = {
  steps: [{ day: day(-1), steps: 8_432 }, { day: TODAY, steps: 9_481 }],
  // Phone and watch both saw last night.
  sleep: [night(TODAY, [23, 0], [6, 30]), night(TODAY, [23, 15], [6, 35])],
};
const healthOf = (id: string) => sql('select day::text as day, steps, sleep_minutes from public.health_days where user_id = $1 order by day', [id]);

async function toWatch(page: Page) {
  await page.getByRole('link', { name: 'Profile' }).last().click();
  await page.getByRole('link', { name: /^Watch / }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Watch' })).toBeVisible();
}

test('steps and sleep arrive on opening, and follow the watch after the check-in', async ({ page }) => {
  const who = await makePerson({
    firstDay: day(-3),
    checkIns: [perfect(day(-1), { steps: 5_000, stepsSource: 'watch' }), perfect(TODAY, { steps: 5_000, stepsSource: 'typed', sleepMinutes: 400, sleepSource: 'watch' })],
  });
  await onPhone(page, { data: DATA });
  await enter(page, who);
  await expect.poll(() => healthOf(who.id)).toEqual([
    { day: day(-1), steps: 8_432, sleep_minutes: null },
    { day: TODAY, steps: 9_481, sleep_minutes: 455 },
  ]);
  // The answer from the watch follows it. The typed one stays.
  await page.getByRole('button', { name: /^Check-in complete/ }).click();
  await expect(page.getByRole('button', { name: /^Sleep/ })).toContainText('7h 35m');
  await expect(page.getByRole('button', { name: /^Steps/ })).toContainText('5,000');
  await page.getByRole('button', { name: 'Close' }).click();

  await toWatch(page);
  await expect(page.getByText('Up to date')).toBeVisible();
  const rows = page.getByRole('listitem');
  expect(await said(rows.filter({ hasText: 'Steps' }).first())).toBe('StepsToday9,481');
  expect(await said(rows.filter({ hasText: 'Sleep' }).first())).toBe('SleepToday7h 35m');
  await shot(page, '10-1-watch', true);
  await sound(page);

  // A walk later, only the day that changed is sent.
  await comeBack(page, { data: { ...DATA, steps: [DATA.steps[0]!, { day: TODAY, steps: 11_020 }] } });
  await expect.poll(async () => (await healthOf(who.id))[1]).toEqual({ day: TODAY, steps: 11_020, sleep_minutes: 455 });
});

test('the steps on Home go up while someone walks', async ({ page }) => {
  // It waits for the real seconds between two readings.
  test.setTimeout(80_000);
  const who = await makePerson({ firstDay: day(-3), checkIns: [perfect(day(-1))], weights: [{ day: TODAY, kg: 68 }] });
  // Yesterday had a nap too, which reading a single day must not mistake for the whole night.
  const nap = { start: at(day(-1), 14).getTime(), end: at(day(-1), 14, 40).getTime() };
  const sleep = [...DATA.sleep, night(day(-1), [23, 0], [6, 0]), nap];
  await onPhone(page, { data: { ...DATA, sleep } });
  await enter(page, who);
  const steps = page.getByRole('link', { name: /^Steps of 12,000/ });
  await expect(steps).toHaveAccessibleName('Steps of 12,000 9,481');
  await expect.poll(async () => (await healthOf(who.id)).length).toBe(2);
  const before = await healthOf(who.id);
  expect(before[0]!.sleep_minutes).toBe(460);

  // Nobody touches the phone. Nothing on the page may jump, and the alarms are left alone.
  await page.evaluate(() => {
    const w = window as any;
    w.notes = 0;
    new MutationObserver(() => (w.notes += document.querySelectorAll('main output').length)).observe(document.body, { childList: true, subtree: true });
  });
  const alarms = async () => (await phoneOf(page)).calls.filter((c) => c === 'LocalNotifications.getPending').length;
  const set = await alarms();
  const sent: { path: string; size: number }[] = [];
  page.on('request', (r) => r.url().includes('/api/') && sent.push({ path: r.url().split('/api/')[1]!, size: r.postData()?.length ?? 0 }));
  const walk = (n: number) => page.evaluate((v) => ((window as any).phone.data.steps[1].steps = v), n);
  await walk(9_730);
  await expect(steps).toHaveAccessibleName('Steps of 12,000 9,730', { timeout: 13_000 });
  await expect(steps.locator('svg')).toHaveCount(0);
  await walk(12_052);
  await expect(steps).toHaveAccessibleName('Steps of 12,000 12,052', { timeout: 13_000 });
  // The goal is reached, and a tick says so.
  await expect(steps.locator('svg')).toHaveCount(1);
  await expect.poll(() => healthOf(who.id)).toEqual([before[0], { ...before[1], steps: 12_052 }]);
  // Each time only the new number is sent, and the past is not loaded again.
  expect(sent.map((r) => r.path)).toEqual(['save', 'save']);
  expect(Math.max(...sent.map((r) => r.size))).toBeLessThan(200);
  expect(await page.evaluate(() => (window as any).notes)).toBe(0);
  expect(await alarms()).toBe(set);
  await shot(page, '10-6-walking');

  // Another screen, or a phone in a pocket, asks for nothing.
  const reads = async () => (await phoneOf(page)).calls.filter((c) => c === 'Health.read').length;
  await page.getByRole('link', { name: 'Food', exact: true }).last().click();
  const asked = await reads();
  await page.waitForTimeout(11_000);
  expect(await reads()).toBe(asked);
});

test('steps that arrive while the days are loading do not keep them out', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3) });
  await onPhone(page, { data: DATA });
  await enter(page, who);
  await expect.poll(async () => (await healthOf(who.id)).length).toBe(2);
  // Something changed elsewhere. The next load is slow, and the watch has something new before it is there.
  await change('profiles', who.id, { display_name: 'Mira' });
  let loads = 0;
  await page.route('**/api/me', async (route) => {
    if (loads++ === 0) await new Promise((done) => setTimeout(done, 3_000));
    await route.fallback().catch(() => {});
  });
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('test.phone')!);
    p.data.steps[1].steps = 11_111;
    localStorage.setItem('test.phone', JSON.stringify(p));
  });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Good evening, Mira' })).toBeVisible({ timeout: 2_500 });
  await expect.poll(async () => (await healthOf(who.id))[1]!.steps).toBe(11_111);
  expect(loads).toBe(2);
});

test('a check-in starts with what the watch says', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { data: DATA });
  await enter(page, who);
  await page.getByRole('button', { name: 'Start check-in' }).click();
  await expect(page.getByText('From your watch')).toBeVisible();
  // More was slept than Health Connect knew a moment ago.
  await comeBack(page, { data: { ...DATA, sleep: [night(TODAY, [22, 0], [6, 30])] } });
  await expect(page.getByText('8h 30m').first()).toBeVisible();
});

test('connecting, half and whole', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { data: DATA, health: { available: 'yes', steps: false, sleep: false, workouts: false, fails: false }, answers: { notifications: true, steps: true, sleep: false, workouts: false } });
  await enter(page, who);
  await toWatch(page);
  await expect(page.getByRole('heading', { name: 'Connect your watch' })).toBeVisible();
  await expect(page.getByText('Up to date')).toHaveCount(0);
  await shot(page, '10-2-connect', true);
  await sound(page);
  await page.getByRole('button', { name: 'Allow' }).click();
  await expect(page.getByRole('heading', { name: 'SBM may not read your sleep and workouts' })).toBeVisible();
  await expect(page.getByText('It is still not allowed.')).toBeVisible();
  await expect.poll(async () => (await healthOf(who.id)).map((h) => h.sleep_minutes)).toEqual([null, null]);
  await shot(page, '10-3-half', true);
  await sound(page);
  await page.getByRole('button', { name: 'Open Health Connect' }).click();
  // Someone who connected before SBM read workouts sees only those missing.
  await comeBack(page, { health: { available: 'yes', steps: true, sleep: true, workouts: false, fails: false } });
  await expect(page.getByRole('heading', { name: 'SBM may not read your workouts' })).toBeVisible();
  await comeBack(page, { health: { available: 'yes', steps: true, sleep: true, workouts: true, fails: false } });
  await expect(page.getByRole('button', { name: 'Allow' })).toHaveCount(0);
  await expect.poll(async () => (await healthOf(who.id)).at(-1)!.sleep_minutes).toBe(455);
});

test('a phone without Health Connect, a read that fails, and nothing recorded', async ({ page }) => {
  await onPhone(page, { health: { available: 'install', steps: false, sleep: false, workouts: false, fails: false } });
  await enter(page, await makePerson());
  await toWatch(page);
  await expect(page.getByRole('heading', { name: 'Health Connect is missing' })).toBeVisible();
  await page.getByRole('button', { name: 'Get Health Connect' }).click();
  await expect.poll(async () => (await phoneOf(page)).calls).toContain('Health.open');

  await comeBack(page, { health: { available: 'yes', steps: true, sleep: true, workouts: true, fails: true } });
  await expect(page.getByText('That did not work')).toBeVisible();
  await page.evaluate(() => ((window as any).phone.health.fails = false));
  await page.getByRole('button', { name: 'Read again' }).click();
  await expect(page.getByText('Up to date')).toBeVisible();
  await expect(page.getByText('Nothing in the last 30 days')).toHaveCount(3);
  await shot(page, '10-4-nothing', true);
  await sound(page);
});

test('a browser says that it cannot read a watch', async ({ page }) => {
  await enter(page, await makePerson());
  await toWatch(page);
  await expect(page.getByRole('heading', { name: 'Only in the Android app' })).toBeVisible();
  await sound(page);
});

test('the largest text of the phone, without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await onPhone(page, { data: DATA, fontScale: 2 });
  await enter(page, await makePerson(), '/', EVENING);
  await expect.poll(() => page.evaluate(() => document.documentElement.style.fontSize)).toBe('20.8px');
  await toWatch(page);
  await largeText(page);
  await expect(page.getByText('Up to date')).toBeVisible();
  await shot(page, '10-5-large', true);
  await sound(page);
});
