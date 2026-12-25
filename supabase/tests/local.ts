import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';

export interface Local {
  url: string;
  publishable: string;
  secret: string;
}

/** Reads the address and keys of the stack on this computer. Never the live project. */
export function readLocal(): Local {
  const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    shell: true,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const s = JSON.parse(out.slice(out.indexOf('{')));
  if (!s.API_URL.startsWith('http://127.0.0.1:')) throw new Error('Not a local Supabase');
  return { url: s.API_URL, publishable: s.PUBLISHABLE_KEY, secret: s.SECRET_KEY };
}

const quiet = { auth: { persistSession: false, autoRefreshToken: false } };
export const client = (l: Local): SupabaseClient => createClient(l.url, l.publishable, quiet);
export const admin = (l: Local): SupabaseClient => createClient(l.url, l.secret, quiet);

/** Runs SQL as the owner, inside the local database container. */
export const sql = (query: string): string =>
  execFileSync(
    'docker',
    ['exec', '-i', 'supabase_db_sbm', 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'],
    { input: query, encoding: 'utf8' },
  ).trim();

export const FAMILY_CODE = 'local test code';
export const PASSWORD = 'local-only-password';
export const newEmail = (name: string): string =>
  `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;

export async function signIn(l: Local, email: string): Promise<{ db: SupabaseClient; id: string }> {
  const db = client(l);
  const { data, error } = await db.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return { db, id: data.user.id };
}

export const today = (shift = 0): string =>
  new Date(Date.now() + shift * 86_400_000).toISOString().slice(0, 10);

export const checkInRow = (user_id: string, change: Record<string, unknown> = {}) => ({
  user_id,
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
