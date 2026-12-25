import type { Page } from '@playwright/test';
import { SAMPLE_DAY } from '../src/domain/guide';
import { enter, expect, largeText, makePerson, said, shot, sound, test } from './support';

const group = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name} `) });

test('what one serving is, next to the person\'s own goals', async ({ page }) => {
  await enter(page, await makePerson({ targets: { protein: 4, water: 2.5, fun: 0.5 } }));
  await page.getByRole('link', { name: 'Food', exact: true }).click();
  await expect(page).toHaveURL('/food');
  await expect(page.getByRole('heading', { level: 1, name: 'Food guide' })).toBeVisible();
  const goals = {
    Protein: '4 a day',
    Fiber: '3 a day',
    Starch: '3.5 a day',
    'Milk or curd': 'Up to 1 a day',
    'Fun foods': 'Up to 0.5 a day',
    Water: '2.5 litres a day',
    'Other drinks': 'No goal',
  };
  for (const [name, goal] of Object.entries(goals)) await expect(group(page, name)).toHaveAccessibleName(`${name} ${goal}`);
  await shot(page, '06-1-groups');
  await sound(page);

  await group(page, 'Protein').click();
  await expect(group(page, 'Protein')).toHaveAttribute('aria-expanded', 'true');
  const protein = page.locator('#food-protein');
  await expect(protein.getByText('Low fat paneer', { exact: true })).toBeVisible();
  await expect(protein.getByText('Dal, rajma and chole count as starch here.')).toBeVisible();
  await shot(page, '06-2-protein');
  await sound(page);

  // A second one opens below it, and the first stays as it was.
  await group(page, 'Fiber').click();
  await expect(page.locator('#food-fiber').getByText('Cooked vegetables')).toBeVisible();
  await expect(protein).toBeVisible();
  await group(page, 'Protein').click();
  await expect(protein).toHaveCount(0);
  await expect(group(page, 'Protein')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#food-fiber')).toBeVisible();
});

test('a sample day that adds up', async ({ page }) => {
  await enter(page, await makePerson(), '/food');
  const day = page.getByRole('region', { name: 'A sample day' });
  await expect.poll(() => said(day.locator('dl'))).toBe('Protein3.5Fiber3Starch3.5Fun1Milk1Water2 L');
  await expect(day.getByRole('button')).toHaveCount(SAMPLE_DAY.length);
  await expect(day.getByRole('button', { pressed: true })).toHaveAccessibleName(/^Breakfast .*Adds 1 protein, 1 starch, 0\.5 milk$/);

  const dinner = day.getByRole('button', { name: /^Dinner / });
  await dinner.click();
  await expect(day.getByRole('button', { pressed: true })).toHaveAccessibleName(/^Dinner .*Adds 1 protein, 1\.5 fiber, 1\.5 starch$/);
  // The bars stay in sight, whichever meal is being read.
  await expect(day.locator('dl')).toBeInViewport({ ratio: 1 });
  await shot(page, '06-3-dinner');
  await sound(page);
});

test('with the largest text on a narrow phone, and with motion switched off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page, await makePerson(), '/food');
  await largeText(page);
  await group(page, 'Starch').click();
  await expect(page.locator('#food-starch')).toBeVisible();
  await shot(page, '06-large-1');
  await sound(page);
  await page.getByRole('button', { name: /^Lunch / }).click();
  await shot(page, '06-large-2');
  await sound(page);
});
