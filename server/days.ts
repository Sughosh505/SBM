import { asPerson, type Database } from './database.ts';

/** What a person may write, column by column. Whose row it is comes from their key, never from here. */
const COLUMNS = {
  profiles: ['display_name', 'height_cm', 'start_weight_kg', 'goal_weight_kg', 'reminders', 'onboarded_at'],
  targets: ['sleep_minutes', 'steps', 'exercise_days', 'food_points', 'protein', 'fiber', 'starch', 'milk', 'fun', 'water'],
  checkins: [
    'sleep_minutes', 'steps', 'sleep_source', 'steps_source', 'exercise', 'exercise_type', 'intensity', 'hunger',
    'protein', 'fiber', 'starch', 'fun', 'milk', 'water', 'targets', 'from_meals',
  ],
  health_days: ['steps', 'sleep_minutes', 'workouts'],
  weights: ['kg'],
  meals: ['name', 'protein', 'fiber', 'starch', 'fun', 'milk', 'water'],
} as const;
type Table = keyof typeof COLUMNS;

/** What tells one row of a person from the next. */
const keysOf = (table: Table) => (table === 'meals' ? ['day', 'meal'] : ['day']);

/** A month of days from the watch is the largest thing the app ever sends. */
const MOST_ROWS = 400;

type Row = Record<string, unknown>;

/** Everything about one person, as rows. Null for someone who no longer exists. */
export async function loadAll(db: Database, id: string): Promise<Row | null> {
  const days = (table: Table) =>
    `(select coalesce(json_agg(r order by r.day), '[]') from public.${table} r where r.user_id = $1) as ${table}`;
  const { rows } = await asPerson(db, id, (c) =>
    c.query(
      `select (select to_json(p) from public.profiles p where p.id = $1) as profile,
              (select to_json(t) from public.targets t where t.user_id = $1) as targets,
              ${days('checkins')}, ${days('health_days')}, ${days('weights')},
              (select coalesce(json_agg(r), '[]') from (
                 select day, meal, ${COLUMNS.meals} from public.meals where user_id = $1 order by day, meal) r) as meals`,
      [id],
    ),
  );
  const all = rows[0]!;
  return all.profile && all.targets ? all : null;
}

/** Whether this is something the app could have sent. The values are judged by the database. */
export function readChange(input: Row): { table: Table; rows: Row[] } | null {
  const { table, rows } = input;
  if (typeof table !== 'string' || !Object.hasOwn(COLUMNS, table) || !Array.isArray(rows)) return null;
  if (rows.length === 0 || rows.length > MOST_ROWS) return null;
  if (!rows.every((r) => typeof r === 'object' && r !== null && !Array.isArray(r))) return null;
  return { table: table as Table, rows: rows as Row[] };
}

/** Writes a person's own rows. Throws what the database says when it refuses them. */
export async function saveRows(db: Database, id: string, table: Table, rows: Row[]): Promise<void> {
  if (table === 'profiles' || table === 'targets') {
    // One row that already exists: only what was sent changes.
    const given = COLUMNS[table].filter((c) => Object.hasOwn(rows[0]!, c));
    if (given.length === 0) return;
    await asPerson(db, id, (c) =>
      c.query(
        `update public.${table} set (${given}) = row (${given.map((k) => `r.${k}`)})
         from json_populate_record(null::public.${table}, $2) r where ${table}.${table === 'profiles' ? 'id' : 'user_id'} = $1`,
        [id, JSON.stringify(rows[0])],
      ),
    );
    return;
  }
  const columns = COLUMNS[table];
  const keys = keysOf(table);
  // The watch may know only a part of a day. What is known already stays.
  const kept = (c: string) => (table === 'health_days' ? `${c} = coalesce(excluded.${c}, kept.${c})` : `${c} = excluded.${c}`);
  await asPerson(db, id, (c) =>
    c.query(
      `insert into public.${table} as kept (user_id, ${keys}, ${columns})
       select $1, ${keys.map((k) => `r.${k}`)}, ${columns.map((k) => `r.${k}`)} from json_populate_recordset(null::public.${table}, $2) r
       on conflict (user_id, ${keys}) do update set ${columns.map(kept)}`,
      [id, JSON.stringify(rows)],
    ),
  );
}
