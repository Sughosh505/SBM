// A stand-in for the local Supabase, for computers without Docker:
//   npm run db
// Inside this process runs a real Postgres, built from the same migrations. In front of it are only
// the parts of Supabase's API that the app and its tests use. Nothing is kept when it stops.
// GitHub runs the same tests against the real Supabase, so a difference between the two shows up.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PORT = Number(process.env.SBM_DB_PORT ?? 55321);
const URL_HERE = `http://127.0.0.1:${PORT}`;
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(root + path, 'utf8');
const PUBLISHABLE = read('.env.development').match(/PUBLISHABLE_KEY=(\S+)/)[1];
const SECRET = 'owner-of-the-stand-in';
const SIGNING = randomBytes(32);
const MIN_PASSWORD = 8;

// ---------------------------------------------------------------- database

const db = await PGlite.create({ extensions: { pgcrypto } });
await db.exec(`
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;
  create role service_role nologin noinherit bypassrls;
  create schema extensions;
  create schema auth;
  grant usage on schema public, extensions, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password_hash text not null,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid
  $$;
`);
for (const file of readdirSync(`${root}supabase/migrations`).toSorted()) await db.exec(read(`supabase/migrations/${file}`));
await db.exec(read('supabase/seed.sql'));

/** Runs one statement as this caller, the way Supabase's API does it. */
const as = (caller, sql, params = []) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(caller.claims)]);
    await tx.exec(`set local role ${caller.role}`);
    return tx.query(sql, params);
  });

const keys = new Map(
  (
    await db.query(`select c.relname as name, array_agg(a.attname::text) as columns
      from pg_index i join pg_class c on c.oid = i.indrelid
      join pg_attribute a on a.attrelid = c.oid and a.attnum = any (i.indkey)
      where i.indisprimary and c.relnamespace = 'public'::regnamespace group by 1`)
  ).rows.map((r) => [r.name, r.columns]),
);

// ---------------------------------------------------------------- answers

class Problem extends Error {
  constructor(status, body) {
    super(body.message ?? body.msg);
    Object.assign(this, { status, body });
  }
}
const json = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const denied = (status, error_code, msg) => new Problem(status, { code: status, error_code, msg });
const base64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const sign = (text) => createHmac('sha256', SIGNING).update(text).digest('base64url');

/** Who is asking: the owner's key, a signed-in person, or nobody. */
function callerOf(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /i, '') ?? request.headers.get('apikey');
  if (token === SECRET) return { role: 'service_role', claims: { role: 'service_role' } };
  if (!token || token === PUBLISHABLE) return { role: 'anon', claims: { role: 'anon' } };
  const [head, body, signature] = token.split('.');
  if (signature !== sign(`${head}.${body}`)) throw new Problem(401, { code: 'PGRST301', message: 'No suitable key or wrong key type' });
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  if (claims.exp * 1000 < Date.now()) throw new Problem(401, { code: 'PGRST303', message: 'JWT expired' });
  return { role: 'authenticated', claims };
}

// ---------------------------------------------------------------- tables

const name = (text) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(text)) throw new Problem(400, { code: 'PGRST100', message: `Not understood here: ${text}` });
  return `"${text}"`;
};
const list = (text) => (text === '*' ? '*' : text.split(',').map((c) => name(c.trim())).join(', '));

async function tables(request, url) {
  const caller = callerOf(request);
  const schema = request.headers.get('accept-profile') ?? request.headers.get('content-profile') ?? 'public';
  if (schema !== 'public') throw new Problem(406, { code: 'PGRST106', message: `Invalid schema: ${schema}` });
  const path = url.pathname.slice('/rest/v1/'.length);
  const body = ['POST', 'PATCH'].includes(request.method) ? await request.text() : '';

  if (path.startsWith('rpc/')) {
    const input = JSON.parse(body || '{}');
    const args = Object.keys(input).map((k, i) => `${name(k)} => $${i + 1}`);
    const { rows } = await as(caller, `select to_json(public.${name(path.slice(4))}(${args})) as answer`, Object.values(input));
    return json(200, rows[0].answer);
  }

  const table = `public.${name(path)}`;
  const params = [];
  const where = [];
  let tail = '';
  for (const [key, value] of url.searchParams) {
    if (['select', 'columns', 'on_conflict'].includes(key)) continue;
    if (key === 'order') tail = ` order by ${value.split(',').map((o) => `${name(o.split('.')[0])}${o.includes('.desc') ? ' desc' : ''}`)}${tail}`;
    else if (key === 'limit' || key === 'offset') tail += ` ${key} ${Number(value)}`;
    else {
      const [, operator, wanted] = value.match(/^(eq|gte|lte|gt|lt)\.(.*)$/) ?? [];
      if (!operator) throw new Problem(400, { code: 'PGRST100', message: `Not understood here: ${key}=${value}` });
      params.push(wanted);
      where.push(`${name(key)} ${{ eq: '=', gte: '>=', lte: '<=', gt: '>', lt: '<' }[operator]} $${params.length}`);
    }
  }
  const filter = where.length ? ` where ${where.join(' and ')}` : '';
  const prefer = request.headers.get('prefer') ?? '';
  const wantsRows = request.method === 'GET' || prefer.includes('return=representation');
  const columns = list(url.searchParams.get('select') ?? '*');
  const back = wantsRows ? ` returning ${columns}` : '';

  let sql;
  if (request.method === 'GET') sql = `select ${columns} from ${table}${filter}${tail}`;
  else if (request.method === 'DELETE') sql = `delete from ${table}${filter}${back}`;
  else {
    const input = JSON.parse(body);
    const given = [...new Set([input].flat().flatMap(Object.keys))].map(name);
    params.push(JSON.stringify([input].flat()));
    const rows = `json_populate_recordset(null::${table}, $${params.length}::text::json)`;
    if (request.method === 'PATCH') {
      sql = `update ${table} set ${given.map((c) => `${c} = given.${c}`)} from (select * from ${rows}) given${filter.replace(/(where|and) "/g, `$1 ${table}."`)}${wantsRows ? ` returning ${columns === '*' ? `${table}.*` : columns.replace(/"/, `${table}."`).replace(/, "/g, `, ${table}."`)}` : ''}`;
    } else {
      const target = url.searchParams.get('on_conflict')?.split(',') ?? keys.get(path);
      const merge = prefer.includes('resolution=merge-duplicates') ? ` on conflict (${target.map(name)}) do update set ${given.map((c) => `${c} = excluded.${c}`)}` : '';
      sql = `insert into ${table} (${given}) select ${given} from ${rows}${merge}${back}`;
    }
  }
  if (!wantsRows) {
    await as(caller, sql, params);
    return json(request.method === 'POST' ? 201 : 204, null);
  }
  const { rows } = await as(caller, `with answer as (${sql}) select coalesce(json_agg(answer), '[]') as body, count(*)::int as n from answer`, params);
  const { body: found, n } = rows[0];
  const status = request.method === 'POST' ? 201 : 200;
  if (!request.headers.get('accept')?.includes('vnd.pgrst.object')) return json(status, found);
  if (n !== 1) throw new Problem(406, { code: 'PGRST116', details: `The result contains ${n} rows`, hint: null, message: 'Cannot coerce the result to a single JSON object' });
  return json(status, found[0]);
}

// ---------------------------------------------------------------- accounts

const hash = (password) => createHash('sha256').update(`stand-in:${password}`).digest('hex');
const refreshTokens = new Map();
const person = (row) => ({
  id: row.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: row.email,
  email_confirmed_at: row.created_at,
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: {},
  identities: [],
  created_at: row.created_at,
  updated_at: row.created_at,
});
function session(row) {
  const now = Math.floor(Date.now() / 1000);
  const text = `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64({ sub: row.id, email: row.email, role: 'authenticated', aud: 'authenticated', iat: now, exp: now + 3600, session_id: randomUUID() })}`;
  const refresh_token = randomBytes(9).toString('base64url');
  refreshTokens.set(refresh_token, row.id);
  return { access_token: `${text}.${sign(text)}`, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token, user: person(row) };
}

async function accounts(request, url) {
  const path = url.pathname.slice('/auth/v1/'.length);
  const input = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
  const one = async (sql, value) => (await db.query(`select * from auth.users where ${sql}`, [value])).rows[0];

  if (path === 'token' && url.searchParams.get('grant_type') === 'password') {
    const row = await one('email = $1', String(input.email).toLowerCase());
    if (!row || row.password_hash !== hash(input.password)) throw denied(400, 'invalid_credentials', 'Invalid login credentials');
    return json(200, session(row));
  }
  if (path === 'token') {
    const id = refreshTokens.get(input.refresh_token);
    const row = id && (await one('id = $1', id));
    if (!row) throw denied(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
    return json(200, session(row));
  }
  if (path === 'signup') throw denied(422, 'signup_disabled', 'Signups not allowed for this instance');
  if (path === 'logout') return json(204, null);
  if (path === 'user') return json(200, person(await one('id = $1', callerOf(request).claims.sub)));

  if (callerOf(request).role !== 'service_role') throw denied(403, 'not_admin', 'User not allowed');
  if (path === 'admin/users' && request.method === 'GET') {
    const { rows } = await db.query('select * from auth.users order by created_at');
    return json(200, { users: rows.map(person), aud: 'authenticated' });
  }
  if (path === 'admin/users') {
    if (String(input.password).length < MIN_PASSWORD) throw denied(422, 'weak_password', 'Password should be at least 8 characters.');
    const { rows } = await db.query(
      'insert into auth.users (email, password_hash) values ($1, $2) on conflict do nothing returning *',
      [String(input.email).toLowerCase(), hash(input.password)],
    );
    if (!rows[0]) throw denied(422, 'email_exists', 'A user with this email address has already been registered');
    return json(200, person(rows[0]));
  }
  if (path.startsWith('admin/users/')) {
    const row = await one('id = $1', path.slice('admin/users/'.length));
    if (!row) throw denied(404, 'user_not_found', 'User not found');
    if (request.method === 'DELETE') await db.query('delete from auth.users where id = $1', [row.id]);
    return json(200, request.method === 'DELETE' ? {} : person(row));
  }
  throw denied(404, 'not_found', `Not made for this stand-in: ${path}`);
}

// ---------------------------------------------------------------- the join function, as it ships

let join;
const settings = { SUPABASE_URL: URL_HERE, SUPABASE_SERVICE_ROLE_KEY: SECRET };
globalThis.Deno = { serve: (handler) => void (join = handler), env: { get: (key) => settings[key] } };
mkdirSync(`${root}supabase/.temp`, { recursive: true });
const built = `${root}supabase/.temp/join.mjs`;
writeFileSync(built, stripTypeScriptTypes(read('supabase/functions/join/index.ts')).replace(/npm:(@supabase\/supabase-js)@[\d.]+/, '$1'));
await import(pathToFileURL(built));

// ---------------------------------------------------------------- server

async function answer(request) {
  const url = new URL(request.url);
  try {
    if (url.pathname.startsWith('/rest/v1/')) return await tables(request, url);
    if (url.pathname.startsWith('/auth/v1/')) return await accounts(request, url);
    if (url.pathname === '/functions/v1/join') return await join(request);
    if (url.pathname === '/stand-in') return json(200, { url: URL_HERE, publishable: PUBLISHABLE, secret: SECRET });
    if (url.pathname === '/stand-in/sql') {
      const results = await db.exec(await request.text(), { rowMode: 'array' });
      const rows = results.findLast((r) => r.fields.length)?.rows ?? [];
      return new Response(rows.map((r) => r.map((v) => (v === null ? '' : String(v))).join('|')).join('\n'));
    }
    return json(404, { message: 'Not found' });
  } catch (error) {
    if (error instanceof Problem) return json(error.status, error.body);
    if (!error.code) console.error(error);
    const status = { 42501: 403, 23503: 409, 23505: 409 }[error.code] ?? 400;
    return json(status === 403 && callerOf(request).role === 'anon' ? 401 : status, { code: error.code, message: error.message, details: error.detail ?? null, hint: error.hint ?? null });
  }
}

const server = createServer(async (req, res) => {
  const open = !req.url.startsWith('/stand-in') && {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
    'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
  };
  if (req.method === 'OPTIONS') return void res.writeHead(204, open || {}).end();
  const parts = [];
  for await (const part of req) parts.push(part);
  const request = new Request(URL_HERE + req.url, { method: req.method, headers: Object.entries(req.headers).map(([k, v]) => [k, String(v)]), body: parts.length ? Buffer.concat(parts) : undefined });
  const response = await answer(request);
  res.writeHead(response.status, { ...Object.fromEntries(response.headers), ...open });
  res.end(Buffer.from(await response.arrayBuffer()));
});
server.listen(PORT, '127.0.0.1', () => console.log(`Stand-in database on ${URL_HERE}. Family code: local test code. Everything in it is gone when it stops.`));
