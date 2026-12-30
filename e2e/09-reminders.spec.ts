import type { Page } from '@playwright/test';
import { perfect } from '../src/domain/testing';
import { day, enter, expect, largeText, makePerson, shot, sound, sql, test, TODAY } from './support';
import { comeBack, onPhone, phoneOf, tell } from './phone';

const row = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name} `) });
const toggle = (page: Page, name: string) => page.getByRole('switch', { name, exact: true });
const remindersOf = async (id: string) => (await sql('select reminders from public.profiles where id = $1', [id]))[0]!.reminders;
const words = async (page: Page) => Object.values((await phoneOf(page)).alarms).map((a) => a.title);
/** The times of these alarms, in the phone's own time zone. */
const ringing = async (page: Page, title: string) =>
  Object.values((await phoneOf(page)).alarms)
    .filter((a) => a.title === title)
    .map((a) => new Date(new Date(a.at).getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16).replace('T', ' '))
    .toSorted();

async function toReminders(page: Page) {
  await page.getByRole('link', { name: 'Profile' }).last().click();
  await page.getByRole('link', { name: /^Reminders / }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reminders' })).toBeVisible();
}

test('switching reminders and changing their time in a browser', async ({ page }) => {
  const who = await makePerson();
  await enter(page, who);
  await toReminders(page);
  await expect(page.getByText('They ring only in the Android app.')).toBeVisible();
  await expect(toggle(page, 'Check-in')).toBeChecked();
  await expect(toggle(page, 'Evening walk')).not.toBeChecked();
  await expect(row(page, 'Weekly weigh-in')).toContainText('Sundays at 7:30 am');
  await sound(page);

  await toggle(page, 'Evening walk').click();
  await expect(toggle(page, 'Evening walk')).toBeChecked();
  await expect(row(page, 'Evening walk')).toContainText('Every day at 6 pm');
  await expect.poll(async () => (await remindersOf(who.id)).walk).toEqual({ on: true, times: ['18:00'] });
  await shot(page, '09-1-reminders', true);

  await row(page, 'Drink water').click();
  const sheet = page.getByRole('dialog', { name: 'Drink water' });
  await sheet.getByLabel('Second time').fill('11:00');
  await expect(sheet.getByText('Pick a different time for each.')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled();
  await sheet.getByLabel('Second time').fill('');
  await expect(sheet.getByText('Pick every time.')).toBeVisible();
  // Typed out of order, they are put in order.
  await sheet.getByLabel('Second time').fill('09:15');
  await shot(page, '09-2-water');
  await sound(page);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(row(page, 'Drink water')).toContainText('Every day at 9:15 am, 11 am and 5 pm');
  await expect.poll(async () => (await remindersOf(who.id)).water).toEqual({ on: true, times: ['09:15', '11:00', '17:00'] });

  await row(page, 'Last call').click();
  await page.getByLabel('Time', { exact: true }).fill('19:00');
  await expect(page.getByText(/^Pick a time before 6/)).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(row(page, 'Last call')).toContainText('4 pm');
});

test('the phone gets the alarms, and only those that are still needed', async ({ page }) => {
  const who = await makePerson({ firstDay: day(-3), checkIns: [perfect(TODAY)] });
  await onPhone(page);
  await enter(page, who);
  await expect.poll(async () => (await ringing(page, 'Time to check in')).length).toBeGreaterThan(28);
  // Today is done, so the first one is tomorrow's, and so is the last call for today.
  expect((await ringing(page, 'Time to check in'))[0]).toBe(`${day(1)} 20:30`);
  expect((await ringing(page, 'Your check-in is still open'))[0]).toBe(`${day(2)} 16:00`);
  expect(await words(page)).not.toContain('Drink some water');
  expect(Object.values((await phoneOf(page)).alarms).every((a) => a.exact)).toBe(true);

  await toReminders(page);
  await toggle(page, 'Drink water').click();
  await expect.poll(() => words(page)).toContain('Drink some water');
  await toggle(page, 'Drink water').click();
  await expect.poll(() => words(page)).not.toContain('Drink some water');

  await row(page, 'Check-in').click();
  await page.getByLabel('Time', { exact: true }).fill('21:15');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(async () => (await ringing(page, 'Time to check in'))[0]).toBe(`${day(1)} 21:15`);

  // Nothing changed, so nothing is set again.
  const before = (await phoneOf(page)).calls.filter((c) => c === 'LocalNotifications.schedule').length;
  await comeBack(page);
  await page.waitForTimeout(300);
  expect((await phoneOf(page)).calls.filter((c) => c === 'LocalNotifications.schedule').length).toBe(before);

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect.poll(() => words(page)).toEqual([]);
});

test('Android is asked once, and a no can be taken back', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { notifications: 'prompt', answers: { notifications: false, steps: true, sleep: true, workouts: true }, maker: 'samsung', batteryFree: false });
  await enter(page, who);
  await expect.poll(async () => (await phoneOf(page)).notifications).toBe('denied');
  await toReminders(page);
  await expect(page.getByRole('heading', { name: 'Reminders are blocked' })).toBeVisible();
  await shot(page, '09-3-blocked', true);
  await sound(page);
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect.poll(async () => (await phoneOf(page)).calls).toContain('Phone.openSettings');
  expect(await words(page)).toEqual([]);

  await comeBack(page, { notifications: 'granted' });
  await expect(page.getByRole('heading', { name: 'They may come late' })).toBeVisible();
  await expect.poll(async () => (await words(page)).length).toBeGreaterThan(30);
  await expect(page.getByText('Never sleeping apps')).toBeVisible();
  await shot(page, '09-4-battery', true);
  await sound(page);
  await page.getByRole('button', { name: 'Let SBM run' }).click();
  await expect(page.getByRole('heading', { name: 'They may come late' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Try a reminder' }).click();
  await expect(page.getByText('One comes in 5 seconds.')).toBeVisible();
});

test('allowing them on the page sets what was planned', async ({ page }) => {
  const who = await makePerson();
  await onPhone(page, { notifications: 'prompt' });
  // Asked before, and put away without an answer.
  await page.addInitScript(() => localStorage.setItem('sbm.asked', '1'));
  await enter(page, who);
  await toReminders(page);
  await page.getByRole('button', { name: 'Allow reminders' }).click();
  await expect.poll(async () => (await words(page)).length).toBeGreaterThan(30);
});

test('without exact alarms they are still set, and no settings page opens by itself', async ({ page }) => {
  await onPhone(page, { exactAlarms: false });
  await enter(page, await makePerson());
  await expect.poll(async () => (await words(page)).length).toBeGreaterThan(30);
  expect(Object.values((await phoneOf(page)).alarms).some((a) => a.exact)).toBe(false);
});

test('a tapped reminder opens its screen, and back leads out again', async ({ page }) => {
  await onPhone(page);
  await enter(page, await makePerson());
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Asha');
  await tell(page, 'localNotificationActionPerformed', { notification: { extra: { route: '/weigh-in' } } });
  await expect(page).toHaveURL('/weigh-in');
  await tell(page, 'backButton');
  await expect(page).toHaveURL('/');

  await toReminders(page);
  await row(page, 'Bedtime').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await tell(page, 'backButton');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await tell(page, 'backButton');
  // The address changes a moment before the page does, and only then does back mean something else.
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
  await tell(page, 'backButton');
  await expect(page).toHaveURL('/');
  expect((await phoneOf(page)).calls).not.toContain('App.minimizeApp');
  await tell(page, 'backButton');
  await expect.poll(async () => (await phoneOf(page)).calls).toContain('App.minimizeApp');
});

test('the largest text, without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await onPhone(page, { maker: 'oneplus', batteryFree: false });
  await enter(page, await makePerson());
  await toReminders(page);
  await largeText(page);
  await expect(page.getByText('They may come late')).toBeVisible();
  await shot(page, '09-5-large', true);
  await sound(page);
  await row(page, 'Drink water').click();
  await shot(page, '09-6-large-sheet');
  await sound(page);
});
