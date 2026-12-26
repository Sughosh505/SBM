import { enter, expect, makePerson, test } from './support';
import { onPhone, phoneOf } from './phone';

const newer = { version: '1.0.99999999', file: '/updates/x.zip', checksum: 'abc', level: 1 };
const calls = async (page: Parameters<typeof phoneOf>[0]) => (await phoneOf(page)).calls;

test('the app shows itself, says that its pages work, and fetches newer ones once', async ({ page }) => {
  await onPhone(page, {}, newer);
  await enter(page, await makePerson());
  await expect.poll(async () => (await phoneOf(page)).next).toBe('b0');
  expect(await calls(page)).toEqual(expect.arrayContaining(['SplashScreen.hide', 'CapacitorUpdater.notifyAppReady']));
  await page.reload();
  await expect.poll(() => calls(page).then((c) => c.filter((x) => x === 'CapacitorUpdater.getNextBundle').length)).toBe(2);
  expect((await phoneOf(page)).bundles).toHaveLength(1);
});

test('pages that are older, broken, or made for a newer app are left alone', async ({ page }) => {
  await onPhone(page, { bundles: [{ id: 'bad', version: newer.version, status: 'error' }] }, newer);
  await enter(page, await makePerson());
  await expect.poll(() => calls(page)).toContain('CapacitorUpdater.list');
  await page.waitForTimeout(200);
  expect((await phoneOf(page)).next).toBeNull();

  for (const latest of [{ ...newer, version: '1.0.1' }, { ...newer, level: 2 }]) {
    const other = await page.context().browser()!.newPage({ baseURL: new URL(page.url()).origin });
    await onPhone(other, {}, latest);
    const asked = other.waitForResponse('**/updates/latest.json');
    await enter(other, await makePerson());
    await asked;
    await other.waitForTimeout(300);
    expect((await phoneOf(other)).bundles).toEqual([]);
    await other.close();
  }
});
