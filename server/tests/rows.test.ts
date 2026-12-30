import { beforeAll, expect, it } from 'vitest';
import { ask, checkInRow, newPerson, put, refusal, sql, today, type Someone } from './local';

// Someone of their own, so this file can run beside the others.
let mia: Someone;
const CHECK = '23514';

beforeAll(async () => {
  mia = await newPerson('Mia');
});

const save = async (table: string, ...rows: Record<string, unknown>[]) => {
  const { status, body } = await ask('save', { key: mia.key, body: { table, rows } });
  return status === 204 ? 'saved' : `${body.result} ${body.code}`;
};
const mine = async (table: string) => (await ask('me', { key: mia.key })).body[table];

it('keeps one check-in a day, and saving again replaces it', async () => {
  expect(await save('checkins', checkInRow({ steps: 5_000 }))).toBe('saved');
  expect(await save('checkins', checkInRow({ steps: 7_000, exercise: 'rest', exercise_type: null, intensity: null }))).toBe('saved');
  const rows = await mine('checkins');
  expect(rows).toHaveLength(1);
  // Everything comes back as it went in: days as text, servings as numbers, goals as an object.
  expect(rows[0]).toMatchObject(checkInRow({ steps: 7_000, exercise: 'rest', exercise_type: null, intensity: null }));
});

it('allows tomorrow for phones ahead of UTC, and nothing later', async () => {
  expect(await save('weights', { day: today(1), kg: 60 })).toBe('saved');
  expect(await save('weights', { day: today(2), kg: 60 })).toBe('refused 42501');
});

it('gives the days back in order', async () => {
  await save('weights', { day: today(-1), kg: 61.5 }, { day: today(-9), kg: 63 });
  expect((await mine('weights')).map((w: { day: string; kg: number }) => [w.day, w.kg])).toEqual([[today(-9), 63], [today(-1), 61.5], [today(1), 60]]);
});

it('keeps what is known when the watch sends only half of a day', async () => {
  await save('health_days', { day: today(), steps: 100, sleep_minutes: 400 }, { day: today(-1), steps: 50, sleep_minutes: null });
  await save('health_days', { day: today(), steps: 900, sleep_minutes: null }, { day: today(-1), sleep_minutes: 420 });
  const days = (await mine('health_days')).map((h: Record<string, unknown>) => [h.day, h.steps, h.sleep_minutes]);
  expect(days).toEqual([[today(-1), 50, 420], [today(), 900, 400]]);
});

it('keeps the workouts of a day until the watch sends others, also from an app that does not know them', async () => {
  const day = today(-4);
  const workouts = [{ kind: 56, minutes: 32 }, { kind: 81, minutes: 45 }];
  const kept = async () => (await mine('health_days')).find((h: { day: string }) => h.day === day);
  expect(await save('health_days', { day, steps: null, sleep_minutes: null, workouts })).toBe('saved');
  expect(await save('health_days', { day, steps: 900, sleep_minutes: null })).toBe('saved');
  expect(await save('health_days', { day, steps: 950, sleep_minutes: null, workouts: null })).toBe('saved');
  expect(await kept()).toMatchObject({ steps: 950, workouts });
  expect(await save('health_days', { day, workouts: [] })).toBe('saved');
  expect(await kept()).toMatchObject({ steps: 950, workouts: [] });
});

it.each([
  ['something else than a list', { kind: 56, minutes: 32 }],
  ['a word', 'run'],
  ['a workout without a length', [{ kind: 56 }]],
  ['a workout without a kind', [{ minutes: 32 }]],
  ['a length in words', [{ kind: 56, minutes: '32' }]],
  ['a workout of no time', [{ kind: 56, minutes: 0 }]],
  ['a workout longer than a day', [{ kind: 56, minutes: 1_441 }]],
  ['one bad workout among good ones', [{ kind: 56, minutes: 32 }, { kind: -1, minutes: 32 }]],
  ['more workouts than a day has room for', Array.from({ length: 21 }, () => ({ kind: 56, minutes: 1 }))],
  ['a long story', [{ kind: 56, minutes: 32, note: Array.from({ length: 2_000 }, (_, i) => i).join() }]],
])('refuses %s as the workouts of a day', async (_, workouts) => {
  expect(await save('health_days', { day: today(-4), workouts })).toBe(`refused ${CHECK}`);
});

it('writes all rows of a change or none', async () => {
  const before = await mine('health_days');
  expect(await save('health_days', { day: today(-5), steps: 10 }, { day: today(-6), steps: -1 })).toBe(`refused ${CHECK}`);
  expect(await mine('health_days')).toEqual(before);
});

it.each([
  ['a kind of exercise without a yes', { exercise: 'missed' }],
  ['a yes without the kind', { exercise_type: null }],
  ['a yes without how hard', { intensity: null }],
  ['more servings than the slider has', { protein: 8.5 }],
  ['less than nothing', { water: -0.25 }],
  ['more water than the slider has', { water: 8.25 }],
  ['an unknown answer', { hunger: 'starving' }],
  ['goals with a piece missing', { targets: { steps: 12_000 } }],
  ['two days of sleep in one', { sleep_minutes: 1_441 }],
])('refuses %s', async (_, change) => {
  expect(await save('checkins', checkInRow(change))).toBe(`refused ${CHECK}`);
});

it('takes as much water as the slider has', async () => {
  expect(await save('checkins', checkInRow({ water: 8 }))).toBe('saved');
});

const mealRow = (change: Record<string, unknown> = {}) => ({ day: today(), meal: 'lunch', name: null, protein: 1, fiber: 0.5, starch: 1, fun: 0, milk: 0, water: 0, ...change });

it('keeps every meal of a day apart, and saving one again replaces only that one', async () => {
  const drink = mealRow({ meal: 'water', protein: 0, fiber: 0, starch: 0, water: 0.75 });
  for (const row of [mealRow(), mealRow({ meal: 'extra-1', name: 'Tea' }), drink, mealRow({ day: today(-1) }), mealRow({ protein: 2 })]) {
    expect(await save('meals', row)).toBe('saved');
  }
  expect(await mine('meals')).toEqual([mealRow({ day: today(-1) }), mealRow({ meal: 'extra-1', name: 'Tea' }), mealRow({ protein: 2 }), drink]);
});

it.each([
  ['a meal nobody knows', { meal: 'brunch' }],
  ['more meals than a day has room for', { meal: 'extra-13', name: 'Snack' }],
  ['a meal of your own before the first', { meal: 'extra-0', name: 'Snack' }],
  ['more servings than the check-in can hold', { starch: 8.5 }],
  ['less than nothing in a meal', { fun: -0.5 }],
  ['a name made of spaces', { meal: 'extra-1', name: '  ' }],
  ['water in a meal', { water: 0.25 }],
  ['food in the water', { meal: 'water', water: 1 }],
])('refuses %s', async (_, change) => {
  expect(await save('meals', mealRow(change))).toBe(`refused ${CHECK}`);
});

it('remembers which answers follow the meals, and takes a check-in from an app that does not know about them', async () => {
  const day = today(-2);
  expect(await save('checkins', checkInRow({ day, from_meals: ['protein', 'water'] }))).toBe('saved');
  const kept = async () => (await mine('checkins')).find((c: { day: string }) => c.day === day).from_meals;
  expect(await kept()).toEqual(['protein', 'water']);
  expect(await save('checkins', checkInRow({ day, from_meals: ['steps'] }))).toBe(`refused ${CHECK}`);
  expect(await save('checkins', checkInRow({ day }))).toBe('saved');
  expect(await kept()).toBeNull();
});

it('refuses impossible weights and goals', async () => {
  expect(await save('weights', { day: today(), kg: 29.9 })).toBe(`refused ${CHECK}`);
  expect(await save('targets', { exercise_days: 8 })).toBe(`refused ${CHECK}`);
  expect(await save('profiles', { display_name: '   ' })).toBe(`refused ${CHECK}`);
  expect(await save('profiles', { height_cm: 17 })).toBe(`refused ${CHECK}`);
  expect(await save('health_days', { day: today(-3) })).toBe(`refused ${CHECK}`);
});

it('answers nonsense with a refusal, not with a fault', async () => {
  expect(await save('weights', { day: 'someday', kg: 60 })).toBe('refused 22007');
  expect(await save('weights', { day: '-infinity', kg: 60 })).toBe(`refused ${CHECK}`);
  expect(await save('weights', { day: today(), kg: 'heavy' })).toBe('refused 22P02');
  expect(await save('weights', { kg: 60 })).toBe('refused 42501');
  expect(await save('weights', { day: today(), kg: 60 }, { day: today(), kg: 61 })).toBe('refused 21000');
});

it('changes only the parts of a profile that were sent', async () => {
  expect(await save('profiles', { height_cm: 171.5, goal_weight_kg: 68 })).toBe('saved');
  expect(await save('profiles', { display_name: 'Maria', onboarded_at: '2026-12-26T14:30:00.000Z' })).toBe('saved');
  expect(await save('profiles', { goal_weight_kg: null })).toBe('saved');
  expect(await save('profiles', { reminders: { walk: { on: true, times: ['18:00'] } } })).toBe('saved');
  const profile = await mine('profile');
  expect(profile).toMatchObject({ display_name: 'Maria', height_cm: 171.5, goal_weight_kg: null, reminders: { walk: { on: true, times: ['18:00'] } } });
  expect(Date.parse(profile.onboarded_at)).toBe(Date.parse('2026-12-26T14:30:00.000Z'));
  expect(Date.parse(profile.updated_at)).toBeGreaterThan(Date.parse(profile.created_at));
});

it('changes goals, and leaves the copies in old check-ins alone', async () => {
  expect(await save('targets', { steps: 8_000, water: 2.25 })).toBe('saved');
  expect(await mine('targets')).toMatchObject({ steps: 8_000, water: 2.25, protein: 3.5 });
  expect((await mine('checkins'))[0].targets.steps).toBe(12_000);
});

it('removes everything about someone when the owner removes their account', async () => {
  const gone = await newPerson('Noa');
  await put('weights', { user_id: gone.id, day: today(), kg: 60 });
  await sql('delete from private.accounts where id = $1', [gone.id]);
  expect((await ask('me', { key: gone.key })).status).toBe(401);
  const left = await sql('select (select count(*) from public.profiles where id = $1) + (select count(*) from public.weights where user_id = $1) as n', [gone.id]);
  expect(left).toEqual([{ n: 0 }]);
});

it('cannot store anything for an account without a profile', async () => {
  const [account] = await sql("insert into private.accounts (email, password) values ($1, 'none') returning id", [`half-${Date.now()}@example.test`]);
  expect(await refusal(put('weights', { user_id: account!.id, day: today(), kg: 60 }, account!.id))).toBe('23503');
});
