import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, expect, inject, it } from 'vitest';
import { checkInRow, signIn, today } from './local';

// Ben's own rows, so this file can run beside the others.
let db: SupabaseClient;
let id: string;
const CHECK = '23514';

beforeAll(async () => {
  ({ db, id } = await signIn(inject('local'), inject('people').ben));
});

const save = async (change: Record<string, unknown>) =>
  (await db.from('checkins').upsert(checkInRow(id, change))).error?.code ?? 'saved';

it('starts a new person with a profile and the standard goals', async () => {
  const [profile, targets] = await Promise.all([
    db.from('profiles').select().single(),
    db.from('targets').select().single(),
  ]);
  expect(profile.data).toMatchObject({ display_name: 'Ben', onboarded_at: null, reminders: {}, first_day: today() });
  expect(targets.data).toMatchObject({
    sleep_minutes: 480, steps: 12_000, exercise_days: 4, food_points: 62,
    protein: 3.5, fiber: 3, starch: 3.5, milk: 1, fun: 1, water: 2,
  });
});

it('keeps one check-in a day, and saving again replaces it', async () => {
  expect(await save({ steps: 5_000 })).toBe('saved');
  expect(await save({ steps: 7_000, exercise: 'rest', exercise_type: null, intensity: null })).toBe('saved');
  const { data } = await db.from('checkins').select('day, steps, exercise, water').eq('day', today());
  expect(data).toEqual([{ day: today(), steps: 7_000, exercise: 'rest', water: 2.25 }]);
});

it('allows tomorrow for phones ahead of UTC, and nothing later', async () => {
  expect(await save({ day: today(1) })).toBe('saved');
  expect(await save({ day: today(2) })).toBe('42501');
});

it.each([
  ['a kind of exercise without a yes', { exercise: 'missed' }],
  ['a yes without the kind', { exercise_type: null }],
  ['a yes without how hard', { intensity: null }],
  ['more servings than the slider has', { protein: 8.5 }],
  ['less than nothing', { water: -0.25 }],
  ['an unknown answer', { hunger: 'starving' }],
  ['goals with a piece missing', { targets: { steps: 12_000 } }],
  ['two days of sleep in one', { sleep_minutes: 1_441 }],
])('refuses %s', async (_, change) => {
  expect(await save(change)).toBe(CHECK);
});

it('refuses impossible weights and goals', async () => {
  const tries = await Promise.all([
    db.from('weights').insert({ user_id: id, day: today(), kg: 29.9 }),
    db.from('targets').update({ exercise_days: 8 }).eq('user_id', id),
    db.from('profiles').update({ display_name: '   ' }).eq('id', id),
    db.from('profiles').update({ height_cm: 17 }).eq('id', id),
    db.from('health_days').insert({ user_id: id, day: today(-3) }),
  ]);
  expect(tries.map((t) => t.error?.code)).toEqual([CHECK, CHECK, CHECK, CHECK, CHECK]);
});

it('lets a person change their goals and profile', async () => {
  const { data: t } = await db.from('targets').update({ steps: 8_000 }).eq('user_id', id).select().single();
  expect(t.steps).toBe(8_000);
  const { data: p } = await db.from('profiles').update({ height_cm: 171.5, goal_weight_kg: 68 }).eq('id', id).select().single();
  expect(p).toMatchObject({ height_cm: 171.5, goal_weight_kg: 68 });
  expect(Date.parse(p.updated_at)).toBeGreaterThan(Date.parse(p.created_at));
});
