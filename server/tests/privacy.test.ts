import { beforeAll, describe, expect, it } from 'vitest';
import { ask, checkInRow, newPerson, put, refusal, sql, today, type Someone } from './local';

const TABLES = ['profiles', 'targets', 'checkins', 'health_days', 'weights', 'meals'] as const;
const owner = (table: string) => (table === 'profiles' ? 'id' : 'user_id');
const DENIED = '42501';
const NOTHING = { protein: 0, fiber: 0, starch: 0, fun: 0, milk: 0, water: 0 };

let asha: Someone;
let ben: Someone;

beforeAll(async () => {
  [asha, ben] = await Promise.all([newPerson('Asha'), newPerson('Ben')]);
  const saved = await Promise.all([
    ask('save', { key: asha.key, body: { table: 'checkins', rows: [checkInRow()] } }),
    ask('save', { key: asha.key, body: { table: 'health_days', rows: [{ day: today(), steps: 9_481, sleep_minutes: 455, workouts: [{ kind: 56, minutes: 32 }] }] } }),
    ask('save', { key: asha.key, body: { table: 'weights', rows: [{ day: today(), kg: 71.4 }] } }),
    ask('save', { key: asha.key, body: { table: 'meals', rows: [{ ...NOTHING, day: today(), meal: 'lunch', protein: 1.5 }] } }),
  ]);
  expect(saved.map((s) => s.status)).toEqual([204, 204, 204, 204]);
});

describe('through the server', () => {
  it('shows a person everything of their own', async () => {
    const { body } = await ask('me', { key: asha.key });
    expect(body.profile.id).toBe(asha.id);
    expect(body.targets.user_id).toBe(asha.id);
    for (const table of ['checkins', 'health_days', 'weights']) {
      expect(body[table].map((r: { user_id: string }) => r.user_id)).toEqual([asha.id]);
    }
    expect(body.meals).toEqual([{ ...NOTHING, day: today(), meal: 'lunch', name: null, protein: 1.5 }]);
  });

  it('shows the other person nothing of it', async () => {
    const { status, body } = await ask('me', { key: ben.key });
    expect(status).toBe(200);
    expect(JSON.stringify(body)).not.toContain(asha.id);
    expect([body.checkins, body.health_days, body.weights, body.meals]).toEqual([[], [], [], []]);
  });

  it('is closed to anyone signed out', async () => {
    const row = { table: 'weights', rows: [{ day: today(), kg: 60 }] };
    for (const key of [undefined, 'made-up', `${asha.key}x`, asha.key.slice(1), asha.id]) {
      expect(await ask('me', { key })).toEqual({ status: 401, body: { result: 'signed-out' } });
      expect(await ask('save', { key, body: row })).toEqual({ status: 401, body: { result: 'signed-out' } });
    }
  });

  it('cannot be talked into writing for someone else', async () => {
    const before = await sql('select kg from public.weights where user_id = $1', [asha.id]);
    // The name on the row is not looked at: it becomes Ben's own.
    await ask('save', { key: ben.key, body: { table: 'weights', rows: [{ user_id: asha.id, day: today(), kg: 99 }] } });
    await ask('save', { key: ben.key, body: { table: 'profiles', rows: [{ id: asha.id, display_name: 'Changed' }] } });
    await ask('save', { key: ben.key, body: { table: 'targets', rows: [{ user_id: asha.id, steps: 1_000 }] } });
    expect(await sql('select kg from public.weights where user_id = $1', [asha.id])).toEqual(before);
    const names = await sql('select id, display_name from public.profiles where id = any ($1) order by display_name', [[asha.id, ben.id]]);
    expect(names).toEqual([{ id: asha.id, display_name: 'Asha' }, { id: ben.id, display_name: 'Changed' }]);
    expect(await sql('select steps from public.targets where user_id = $1', [asha.id])).toEqual([{ steps: 12_000 }]);
  });

  it('reaches no other table and no other column', async () => {
    const tables = ['accounts', 'private.accounts', 'sessions', 'pg_roles', 'weights; drop table public.weights', '__proto__', 'constructor', '', 7, null];
    for (const table of tables) {
      expect(await ask('save', { key: ben.key, body: { table, rows: [{ day: today(), kg: 60 }] } })).toMatchObject({ status: 400 });
    }
    const [before] = await sql('select * from public.profiles where id = $1', [ben.id]);
    const body = { table: 'profiles', rows: [{ first_day: '2020-01-01', created_at: '2020-01-01', 'height_cm = 1, id': 5 }] };
    expect((await ask('save', { key: ben.key, body })).status).toBe(204);
    expect(await sql('select * from public.profiles where id = $1', [ben.id])).toEqual([before]);
  });

  it('takes a limited number of rows', async () => {
    const days = (n: number) => Array.from({ length: n }, (_, i) => ({ day: today(-i), steps: i }));
    expect((await ask('save', { key: ben.key, body: { table: 'health_days', rows: days(400) } })).status).toBe(204);
    for (const rows of [[], days(401), 'all', { day: today() }, [null], [[1]], ['x']]) {
      expect(await ask('save', { key: ben.key, body: { table: 'health_days', rows } })).toEqual({ status: 400, body: { result: 'refused' } });
    }
  });
});

// The second lock. Even if the server asked for the wrong person's rows, the database would not give them.
describe.each(TABLES)('the database itself, %s', (table) => {
  it('shows a person their own row and nobody else', async () => {
    const mine = await sql(`select * from public.${table}`, [], asha.id);
    expect(mine.map((r) => r[owner(table)])).toEqual([asha.id]);
    expect(await sql(`select * from public.${table} where ${owner(table)} = $1`, [asha.id], ben.id)).toEqual([]);
    expect(await sql(`select * from public.${table}`, [], '')).toEqual([]);
  });

  it('lets nobody change or delete a row of the other person', async () => {
    const change = { profiles: "display_name = 'X'", targets: 'steps = 1000', checkins: 'steps = 1', health_days: 'steps = 1', weights: 'kg = 30', meals: 'protein = 8' }[table];
    expect(await sql(`update public.${table} set ${change} where ${owner(table)} = $1 returning 1`, [asha.id], ben.id)).toEqual([]);
    expect(await refusal(sql(`delete from public.${table}`, [], ben.id))).toBe(DENIED);
    expect(await sql(`select 1 from public.${table} where ${owner(table)} = $1`, [asha.id])).toHaveLength(1);
  });
});

describe('the database itself', () => {
  it('refuses rows written for someone else, or for nobody', async () => {
    const day = today(-1);
    for (const as of [ben.id, '']) {
      expect(await refusal(put('checkins', { user_id: asha.id, ...checkInRow({ day }) }, as))).toBe(DENIED);
      expect(await refusal(put('health_days', { user_id: asha.id, day, steps: 1 }, as))).toBe(DENIED);
      expect(await refusal(put('weights', { user_id: asha.id, day, kg: 60 }, as))).toBe(DENIED);
      expect(await refusal(put('meals', { user_id: asha.id, day, meal: 'dinner', ...NOTHING }, as))).toBe(DENIED);
    }
  });

  it('does not let a person hand over a row, make a profile, or move the joining day', async () => {
    const tries = [
      sql('update public.weights set user_id = $1', [ben.id], asha.id),
      sql('update public.meals set user_id = $1', [ben.id], asha.id),
      sql('update public.targets set user_id = $1', [ben.id], asha.id),
      sql("update public.profiles set first_day = '2020-01-01'", [], asha.id),
      put('profiles', { id: asha.id, display_name: 'Me', first_day: today() }, asha.id),
      put('targets', { user_id: asha.id }, asha.id),
    ];
    expect(await Promise.all(tries.map(refusal))).toEqual([DENIED, DENIED, DENIED, DENIED, DENIED, DENIED]);
  });

  it('keeps accounts, keys and settings out of reach', async () => {
    for (const table of ['accounts', 'sessions', 'tries', 'settings', 'migrations']) {
      expect(await refusal(sql(`select * from private.${table}`, [], asha.id))).toBe(DENIED);
    }
    expect(await refusal(sql('create table public.mine (a int)', [], asha.id))).toBe(DENIED);
  });

  it('has row security on every table a person can reach', async () => {
    const tables = await sql("select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1");
    expect(tables).toEqual(TABLES.toSorted().map((relname) => ({ relname, relrowsecurity: true })));
    // Neither a person nor the owner is someone the rules do not apply to, here as on the live database.
    expect(await sql('select rolsuper, rolbypassrls from pg_roles where rolname = session_user')).toEqual([{ rolsuper: false, rolbypassrls: false }]);
    expect(await sql("select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'person'")).toEqual([{ rolsuper: false, rolbypassrls: false, rolcanlogin: false }]);
  });
});
