import { spawn } from 'node:child_process';
import { DB_PORT } from '../../scripts/ports.mjs';

/** The server on this computer that these tests talk to. Never the live one. */
export const server = () => `http://127.0.0.1:${process.env.SBM_DB_PORT ?? DB_PORT}`;

/** Starts one with an empty database, for whoever asks next in this process. Answers with how to stop it. */
export async function startServer(port: number): Promise<() => void> {
  process.env.SBM_DB_PORT = String(port);
  const child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', 'scripts/database.mjs'], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise<void>((ready, failed) => {
    child.stdout.once('data', () => ready());
    child.once('exit', (code) => failed(new Error(`The server stopped with ${code}`)));
  });
  return () => void child.kill();
}

/**
 * Runs SQL and answers with its rows. As the owner, or with `as` the way the server does it for this
 * person. Throws the five-letter code of the database when it refuses.
 */
export async function sql<T = Record<string, any>>(text: string, values: unknown[] = [], as?: string): Promise<T[]> {
  const rows = /^\s*(select|with)\b|\breturning\b/i.test(text);
  const response = await fetch(`${server()}/sql`, { method: 'POST', body: JSON.stringify({ text, values, as, rows }) });
  const answer = await response.json();
  if (!response.ok) throw Object.assign(new Error(answer.message), { code: answer.code });
  return answer;
}

/** 'done', or the code of the database's refusal. */
export const refusal = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'done',
    (error: { code: string }) => error.code,
  );

export interface Reply {
  status: number;
  body: any;
}

/** Asks the server what the app asks it. */
export async function ask(path: string, { key, body, headers }: { key?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Reply> {
  const response = await fetch(`${server()}/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

export const PASSWORD = 'local-only-password';
export const newEmail = (name: string): string =>
  `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;

export interface Someone {
  key: string;
  id: string;
  email: string;
}

/** Someone new, who joined the way everyone does. */
export async function newPerson(name: string, change: Record<string, unknown> = {}): Promise<Someone> {
  const { status, body } = await ask('join', { body: { name, email: newEmail(name.toLowerCase()), password: PASSWORD, today: today(), ...change } });
  if (status !== 200) throw new Error(`${name} could not join: ${status} ${body?.result}`);
  return body;
}

export const today = (shift = 0): string =>
  new Date(Date.now() + shift * 86_400_000).toISOString().slice(0, 10);

export const checkInRow = (change: Record<string, unknown> = {}) => ({
  day: today(),
  sleep_minutes: 455,
  steps: 9_481,
  sleep_source: 'watch',
  steps_source: 'watch',
  exercise: 'done',
  exercise_type: 'cardio',
  intensity: 'light',
  hunger: 'short',
  protein: 3.5,
  fiber: 3,
  starch: 3.5,
  fun: 1,
  milk: 1,
  water: 2.25,
  targets: {
    sleepMinutes: 480, steps: 12_000, exerciseDays: 4, foodPoints: 62,
    protein: 3.5, fiber: 3, starch: 3.5, milk: 1, fun: 1, water: 2,
  },
  ...change,
});

type Row = Record<string, unknown>;
const taken = (row: Row) => Object.keys(row).map((k) => `r.${k}`);

/** Puts rows straight into a table, past the server. */
export const put = (table: string, rows: Row | Row[], as?: string) => {
  const all = [rows].flat();
  return sql(
    `insert into public.${table} (${Object.keys(all[0]!)}) select ${taken(all[0]!)} from json_populate_recordset(null::public.${table}, $1) r`,
    [JSON.stringify(all)],
    as,
  );
};

/** Changes someone's profile or goals, past the server. */
export const change = (table: 'profiles' | 'targets', id: string, row: Row) =>
  sql(
    `update public.${table} set (${Object.keys(row)}) = row (${taken(row)})
     from json_populate_record(null::public.${table}, $2) r where ${table}.${table === 'profiles' ? 'id' : 'user_id'} = $1`,
    [id, JSON.stringify(row)],
  );
