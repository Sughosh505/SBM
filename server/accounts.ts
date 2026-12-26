import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { codeOf, type Connection, type Database } from './database.ts';

// ---------------------------------------------------------------- passwords

/** What OWASP advises for scrypt. Slow on purpose: a stolen list of passwords stays useless. */
const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const LENGTH = 32;

const stretch = (password: string, salt: Buffer): Promise<Buffer> =>
  new Promise((done, failed) => {
    scrypt(password.normalize('NFKC'), salt, LENGTH, COST, (error, key) => (error ? failed(error) : done(key)));
  });

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt.${salt.toString('base64url')}.${(await stretch(password, salt)).toString('base64url')}`;
}

/** For an email nobody has, so that the answer takes as long as a wrong password would. */
const NOBODY = `scrypt.${randomBytes(16).toString('base64url')}.${randomBytes(LENGTH).toString('base64url')}`;

async function matches(password: string, stored: string): Promise<boolean> {
  const [, salt = '', key = ''] = stored.split('.');
  const wanted = Buffer.from(key, 'base64url');
  const given = await stretch(password, Buffer.from(salt, 'base64url'));
  return wanted.length === given.length && timingSafeEqual(wanted, given);
}

// ---------------------------------------------------------------- phones that are signed in

const fingerprint = (text: string) => createHash('sha256').update(text).digest('base64url');

async function newKey(c: Connection, account: string): Promise<string> {
  const key = randomBytes(32).toString('base64url');
  await c.query('insert into private.sessions (key, account) values ($1, $2)', [fingerprint(key), account]);
  return key;
}

/** Whose phone this is, or null. A key that was not used for half a year no longer works. */
export async function whoIs(db: Database, key: string | null): Promise<string | null> {
  if (!key) return null;
  return db.transaction(async (c) => {
    const { rows } = await c.query<{ account: string; stale: boolean }>(
      `select account, used_at < now() - interval '1 day' as stale from private.sessions
       where key = $1 and used_at > now() - interval '180 days'`,
      [fingerprint(key)],
    );
    if (rows[0]?.stale) await c.query('update private.sessions set used_at = now() where key = $1', [fingerprint(key)]);
    return rows[0]?.account ?? null;
  });
}

export const forgetKey = (db: Database, key: string | null) =>
  db.transaction((c) => c.query('delete from private.sessions where key = $1', [fingerprint(key ?? '')]));

// ---------------------------------------------------------------- too many tries

/**
 * Counts this try, unless one of these has tried too often in the last quarter of an hour. One request
 * at a time, and before anything is checked, so a burst of guesses is counted as well.
 */
async function mayTry(c: Connection, who: string[]): Promise<boolean> {
  await c.query('select pg_advisory_xact_lock(727002)', []);
  const { rows } = await c.query<{ busy: boolean }>(
    `select coalesce(bool_or(n >= (select tries from private.settings)), false) as busy
     from (select count(*) as n from private.tries where who = any ($1) and at > now() - interval '15 minutes' group by who) t`,
    [who],
  );
  if (rows[0]!.busy) return false;
  await c.query("delete from private.tries where at < now() - interval '1 day'", []);
  await c.query('insert into private.tries (who) select unnest($1::text[])', [who]);
  return true;
}

// ---------------------------------------------------------------- setting up, signing in

export interface Welcome {
  key: string;
  id: string;
  email: string;
}

export type JoinProblem = 'invalid' | 'weak-password' | 'email-taken' | 'full' | 'busy';
export type SignInProblem = 'wrong' | 'busy';

const text = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max ? value.trim() : null;

/** The day on the person's phone, kept within a day of ours. */
function firstDay(value: unknown): string {
  const allowed = [0, -1, 1].map((n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10));
  return allowed.find((day) => day === value) ?? allowed[0]!;
}

/** Makes someone's account, profile and goals, all at once or not at all. */
export async function join(db: Database, input: Record<string, unknown>, from: string): Promise<Welcome | JoinProblem> {
  const name = text(input.name, 40);
  const email = text(input.email, 254)?.toLowerCase();
  const { password } = input;
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) return 'invalid';
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) return 'weak-password';

  if (!(await db.transaction((c) => mayTry(c, [fingerprint(`join ${from}`)])))) return 'busy';

  const hash = await hashPassword(password);
  try {
    return await db.transaction(async (c) => {
      const { rows } = await c.query<{ id: string }>('insert into private.accounts (email, password) values ($1, $2) returning id', [email, hash]);
      const { id } = rows[0]!;
      await c.query('insert into public.profiles (id, display_name, first_day) values ($1, $2, $3)', [id, name, firstDay(input.today)]);
      await c.query('insert into public.targets (user_id) values ($1)', [id]);
      return { key: await newKey(c, id), id, email };
    });
  } catch (error) {
    if (codeOf(error) === '23505') return 'email-taken';
    if (codeOf(error) === 'SBM01') return 'full';
    throw error;
  }
}

export async function signIn(db: Database, input: Record<string, unknown>, from: string): Promise<Welcome | SignInProblem> {
  const email = text(input.email, 254)?.toLowerCase() ?? '';
  const password = typeof input.password === 'string' && input.password.length <= 72 ? input.password : '';
  const who = [fingerprint(`email ${email}`), fingerprint(`from ${from}`)];

  const found = await db.transaction(async (c) => {
    if (!(await mayTry(c, who))) return 'busy' as const;
    const { rows } = await c.query<{ id: string; password: string }>('select id, password from private.accounts where email = $1', [email]);
    return rows[0] ?? null;
  });
  if (found === 'busy') return 'busy';

  const right = await matches(password, found?.password ?? NOBODY);
  if (!found || !right) return 'wrong';
  return db.transaction(async (c) => {
    await c.query('delete from private.tries where who = any ($1)', [who]);
    return { key: await newKey(c, found.id), id: found.id, email };
  });
}
