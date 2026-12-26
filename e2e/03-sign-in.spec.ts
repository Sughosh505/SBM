import type { Page } from '@playwright/test';
import { newEmail, PASSWORD } from '../supabase/tests/local';
import { API, db, enter, EVENING, expect, largeText, makePerson, shot, sound, test, TODAY } from './support';

const fillJoin = async (page: Page, email: string, password = PASSWORD) => {
  await page.getByLabel('First name').fill('Asha');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('someone joins and sets up', async ({ page }) => {
  await page.clock.setFixedTime(EVENING);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await shot(page, '03-sign-in');
  await sound(page);
  await page.getByRole('link', { name: 'Set up an account' }).click();

  await button(page, 'Create account').click();
  await expect(page.getByText('What should we call you?')).toBeVisible();
  await expect(page.getByText('Fill in a full email address.')).toBeVisible();
  const email = newEmail('join');
  await fillJoin(page, email, 'short');
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await shot(page, '03-join-short-password');
  await sound(page);

  await fillJoin(page, email);
  await expect(page.getByRole('heading', { name: 'Hello Asha. These are your goals.' })).toBeVisible();
  await expect(page.getByText('8h a night')).toBeVisible();
  await expect(page.getByText('12,000 a day')).toBeVisible();
  await shot(page, '03-welcome-goals');
  await sound(page);
  await button(page, 'Sounds good').click();

  await expect(page.getByRole('heading', { name: 'How tall are you?' })).toBeFocused();
  await page.getByLabel('Height in cm').fill('172');
  await button(page, 'Next').click();

  await expect(page.getByRole('heading', { name: 'What do you weigh now?' })).toBeVisible();
  const weight = page.getByRole('slider', { name: 'Weight' });
  await button(page, 'More weight').click();
  await expect(weight).toHaveValue('70.1');
  await shot(page, '03-welcome-weight');
  await sound(page);
  await button(page, 'Next').click();

  await expect(page.getByRole('heading', { name: 'What weight would you like to reach?' })).toBeVisible();
  await page.getByLabel('Goal weight in kg').fill('64.5');
  await button(page, 'Finish').click();
  await expect(page).toHaveURL('/');

  const { data } = await db.from('profiles').select().eq('height_cm', 172).order('created_at', { ascending: false }).limit(1).single();
  expect(data).toMatchObject({ display_name: 'Asha', first_day: TODAY, start_weight_kg: 70.1, goal_weight_kg: 64.5 });
  expect(data.onboarded_at).not.toBeNull();
  const { data: weights } = await db.from('weights').select('day,kg').eq('user_id', data.id);
  expect(weights).toEqual([{ day: TODAY, kg: 70.1 }]);

  // Still signed in, and not asked again.
  await page.reload();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('Asha')).toBeVisible();
});

test('height and weight can be skipped', async ({ page }) => {
  const who = await makePerson({ profile: { onboarded_at: null, height_cm: null, start_weight_kg: null, goal_weight_kg: null } });
  await enter(page, who);
  await expect(page).toHaveURL('/welcome');
  await button(page, 'Sounds good').click();
  await button(page, 'Skip').click();
  await expect(page.getByRole('heading', { name: 'What do you weigh now?' })).toBeVisible();
  await button(page, 'Back').click();
  await expect(page.getByRole('heading', { name: 'How tall are you?' })).toBeVisible();
  await button(page, 'Skip').click();
  await expect(page.getByRole('heading', { name: 'What do you weigh now?' })).toBeVisible();
  await button(page, 'Skip').click();
  await expect(page).toHaveURL('/');
  const { data } = await db.from('profiles').select().eq('id', who.id).single();
  expect([data.height_cm, data.start_weight_kg, data.goal_weight_kg]).toEqual([null, null, null]);
  expect(data.onboarded_at).not.toBeNull();
});

test('signing in: wrong password, then the right one', async ({ page }) => {
  const who = await makePerson();
  await page.clock.setFixedTime(EVENING);
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await button(page, 'Show password').click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await button(page, 'Sign in').click();
  await expect(page.getByRole('alert')).toHaveText('That email and password do not match. Check both and try again.');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Password', { exact: true }).press('Enter');
  await expect(page).toHaveURL('/');
});

test('joining says when the email is taken, and when there is no room left', async ({ page }) => {
  const who = await makePerson();
  await page.goto('/join');
  await fillJoin(page, who.email);
  await expect(page.getByText('This email already has an account. Sign in instead.')).toBeVisible();

  await page.route('**/functions/v1/join', (r) => r.fulfill({ status: 403, json: { result: 'full' }, headers: { 'access-control-allow-origin': '*' } }));
  await fillJoin(page, newEmail('late'));
  await expect(page.getByRole('alert')).toHaveText('There is no room for another account. Ask the person who gave you SBM.');
});

test('no internet: signing in says so, and a phone that was signed in still opens', async ({ page, context }) => {
  const who = await makePerson();
  await page.goto('/sign-in');
  await context.setOffline(true);
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await button(page, 'Sign in').click();
  await expect(page.getByRole('alert')).toHaveText('There is no internet connection. Connect and try again.');
  await context.setOffline(false);
  await button(page, 'Sign in').click();
  await expect(page.getByText('Asha')).toBeVisible();

  await page.route(API, (r) => r.abort());
  await page.reload();
  await expect(page.getByText('Asha')).toBeVisible();
});

test('the first load failing offers another try', async ({ page }) => {
  const who = await makePerson();
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 500, body: '{}' }));
  await enter(page, who);
  await expect(page.getByRole('main', { name: 'Loading' })).toBeVisible();
  await shot(page, '03-loading');
  await expect(page.getByRole('heading', { name: 'We could not load your days' })).toBeVisible({ timeout: 20_000 });
  await shot(page, '03-failed');
  await sound(page);
  await page.unroute('**/rest/v1/**');
  await button(page, 'Try again').click();
  await expect(page.getByText('Asha')).toBeVisible();
});

test('an account that never joined gets a way out', async ({ page }) => {
  const email = newEmail('stranger');
  const { data } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  await enter(page, { id: data.user!.id, email });
  await expect(page.getByRole('heading', { name: 'This account is not part of SBM' })).toBeVisible();
  await button(page, 'Sign in with another account').click();
  await expect(page).toHaveURL('/sign-in');
});

test('the ruler follows a finger, a flick, the keys and the buttons', async ({ page }) => {
  const who = await makePerson({ profile: { onboarded_at: null } });
  // The test clock also stops the time inside touch events, and a flick needs it.
  await enter(page, who, '/welcome', 'real time');
  await button(page, 'Sounds good').click();
  const slider = page.getByRole('slider', { name: 'Height' });
  await expect(slider).toHaveValue('165');
  await expect(slider).toHaveAttribute('aria-valuetext', '165 cm');
  const box = (await page.locator('canvas').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + 30];
  await page.waitForTimeout(400);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 8 });
  await page.waitForTimeout(200);
  await page.mouse.up();
  await expect(slider).toHaveValue('170');

  // The drag alone gives 7 or 8 cm. More than that is the throw. A busy computer can lift the finger
  // too late for a throw, so it may try again.
  await expect(async () => {
    const before = Number(await slider.inputValue());
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(1_000);
    expect(before - Number(await slider.inputValue())).toBeGreaterThan(10);
  }).toPass({ timeout: 10_000 });
  await page.waitForTimeout(900);

  await page.getByLabel('Height in cm').fill('150');
  await page.getByLabel('Height in cm').press('Enter');
  await expect(slider).toHaveValue('150');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('151');
  await button(page, 'Less height').click();
  await expect(slider).toHaveValue('150');
  await page.getByLabel('Height in cm').fill('999');
  await page.getByLabel('Height in cm').press('Enter');
  await expect(slider).toHaveValue('230');
  await expect(button(page, 'More height')).toBeDisabled();
});

test('everything fits with large text on a small phone', async ({ page }) => {
  await page.goto('/join');
  await largeText(page);
  await sound(page);
  await shot(page, '03-join-large', true);
  const who = await makePerson({ profile: { onboarded_at: null, display_name: 'Annapoorani Lakshmi' } });
  await enter(page, who, '/welcome');
  await expect(page.getByRole('heading', { name: /Hello Annapoorani/ })).toBeVisible();
  await largeText(page);
  await sound(page);
  await shot(page, '03-welcome-large', true);
  await button(page, 'Sounds good').click();
  await expect(page.getByRole('heading', { name: 'How tall are you?' })).toBeVisible();
  await sound(page);
  await shot(page, '03-height-large', true);
});
