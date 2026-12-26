import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, inject, it } from 'vitest';
import { checkInRow, client, signIn, sql, today } from './local';

const TABLES = ['profiles', 'targets', 'checkins', 'health_days', 'weights'] as const;
const owner = (table: string) => (table === 'profiles' ? 'id' : 'user_id');
const DENIED = '42501';

let asha: { db: SupabaseClient; id: string };
let ben: typeof asha;
let stranger: typeof asha;
let visitor: SupabaseClient;

beforeAll(async () => {
  const local = inject('local');
  const people = inject('people');
  [asha, ben, stranger] = await Promise.all([
    signIn(local, people.asha),
    signIn(local, people.ben),
    signIn(local, people.stranger),
  ]);
  visitor = client(local);
  const saved = await Promise.all([
    asha.db.from('checkins').insert(checkInRow(asha.id)),
    asha.db.from('health_days').insert({ user_id: asha.id, day: today(), steps: 9_481, sleep_minutes: 455 }),
    asha.db.from('weights').insert({ user_id: asha.id, day: today(), kg: 71.4 }),
  ]);
  expect(saved.map((s) => s.error)).toEqual([null, null, null]);
});

describe.each(TABLES)('%s', (table) => {
  it('shows a person their own row', async () => {
    const { data, error } = await asha.db.from(table).select();
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data![0][owner(table)]).toBe(asha.id);
  });

  it('never shows it to the other person, or to an account that never joined', async () => {
    for (const other of [ben, stranger]) {
      const { data, error } = await other.db.from(table).select().eq(owner(table), asha.id);
      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
  });

  it('is closed to anyone signed out', async () => {
    const { data, error } = await visitor.from(table).select();
    expect(data).toBeNull();
    expect(error?.code).toBe(DENIED);
  });

  it('cannot be changed or deleted by the other person', async () => {
    const change = { profiles: { display_name: 'X' }, targets: { steps: 1000 }, checkins: { steps: 1 }, health_days: { steps: 1 }, weights: { kg: 30 } }[table];
    const { data } = await ben.db.from(table).update(change).eq(owner(table), asha.id).select();
    expect(data).toEqual([]);
    const gone = await ben.db.from(table).delete().eq(owner(table), asha.id);
    expect(gone.error?.code).toBe(DENIED);
    expect(sql(`select count(*) from public.${table} where ${owner(table)} = '${asha.id}'`)).toBe('1');
  });
});

describe('writing for someone else', () => {
  it('is refused', async () => {
    const tries = await Promise.all([
      ben.db.from('checkins').insert(checkInRow(asha.id, { day: today(-1) })),
      ben.db.from('health_days').insert({ user_id: asha.id, day: today(-1), steps: 1 }),
      ben.db.from('weights').insert({ user_id: asha.id, day: today(-1), kg: 60 }),
      ben.db.from('checkins').upsert(checkInRow(asha.id)),
    ]);
    expect(tries.map((t) => t.error?.code)).toEqual([DENIED, DENIED, DENIED, DENIED]);
  });
  it('cannot be done by handing over a row either', async () => {
    const { error } = await asha.db.from('weights').update({ user_id: ben.id }).eq('user_id', asha.id);
    expect(error?.code).toBe(DENIED);
  });
});

describe('an account that never joined', () => {
  it('can store nothing at all', async () => {
    const { db, id } = stranger;
    const tries = await Promise.all([
      db.from('profiles').insert({ id, display_name: 'Me', first_day: today() }),
      db.from('targets').insert({ user_id: id }),
      db.from('checkins').insert(checkInRow(id)),
      db.from('health_days').insert({ user_id: id, day: today(), steps: 1 }),
      db.from('weights').insert({ user_id: id, day: today(), kg: 60 }),
    ]);
    // Refused by rights for the first two, by the missing profile (23503) for the rest.
    expect(tries.map((t) => t.error?.code)).toEqual([DENIED, DENIED, '23503', '23503', '23503']);
  });
});

describe('things only the join function decides', () => {
  it('cannot be changed by a person', async () => {
    const tries = await Promise.all([
      asha.db.from('profiles').update({ first_day: '2020-01-01' }).eq('id', asha.id),
      asha.db.from('profiles').delete().eq('id', asha.id),
      asha.db.from('targets').update({ user_id: ben.id }).eq('user_id', asha.id),
    ]);
    expect(tries.map((t) => t.error?.code)).toEqual([DENIED, DENIED, DENIED]);
  });
  it('leaves the number of places out of reach', async () => {
    for (const db of [visitor, asha.db]) {
      expect((await db.schema('private').from('room').select()).error).not.toBeNull();
      expect((await db.schema('private').from('room').update({ places: 9 }).eq('only_one', true)).error).not.toBeNull();
    }
    expect(sql("select bool_or(has_schema_privilege(r, 'private', 'usage')) from unnest(array['anon', 'authenticated']) r")).toMatch(/^f/);
  });
  it('has sign-ups switched off', async () => {
    const { error } = await visitor.auth.signUp({ email: 'someone@example.test', password: 'local-only-password' });
    expect(error?.code).toBe('signup_disabled');
  });
});

it('has row security on every table in public', () => {
  expect(sql("select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toBe('0');
  expect(sql("select string_agg(relname, ',' order by relname) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'"))
    .toBe('checkins,health_days,profiles,targets,weights');
});
