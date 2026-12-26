// The whole server: setting up an account, signing in and out, loading, saving. Vercel runs it through
// api/index.ts, and the tests run the very same code through scripts/database.mjs.
import { forgetKey, join, signIn, whoIs } from './accounts.ts';
import { codeOf, type Database } from './database.ts';
import { loadAll, readChange, saveRows } from './days.ts';

/** Where the Android app's own pages live. The website needs no permission: it has the same address. */
const PHONE = 'https://localhost';
/** A check-in is about 1 kB, a month from the watch about 3 kB. */
const MOST_BYTES = 100_000;

const HEADERS = { 'Cache-Control': 'no-store', Vary: 'Origin' };

/** What the database says about values no answer of the app can have. Asking again will not help. */
const REFUSED = /^(22|23|42501|21000)/;

type Row = Record<string, unknown>;

const reply = (status: number, body?: Row) =>
  body ? Response.json(body, { status, headers: HEADERS }) : new Response(null, { status, headers: HEADERS });

async function read(request: Request): Promise<Row | null> {
  const text = await request.text();
  if (text.length > MOST_BYTES) return null;
  try {
    const body = JSON.parse(text);
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

const ROUTES = new Set(['GET ', 'GET me', 'POST join', 'POST sign-in', 'POST sign-out', 'POST save']);
const JOIN_STATUS = { invalid: 400, 'weak-password': 400, full: 403, 'email-taken': 409, busy: 429 };
const SIGN_IN_STATUS = { wrong: 401, busy: 429 };

async function route(request: Request, db: Database | null): Promise<Response> {
  const { pathname } = new URL(request.url);
  const what = `${request.method} ${pathname.replace(/^\/api\/?/, '').replace(/\/$/, '')}`;
  if (!ROUTES.has(what)) return reply(404, { result: 'not-found' });
  if (!db) return reply(503, { result: 'no-database' });

  if (what === 'GET ') {
    await db.transaction((c) => c.query('select 1', []));
    return reply(200, { result: 'ok' });
  }

  // Vercel puts the caller's address here itself, so it cannot be made up.
  const from = request.headers.get('x-real-ip') ?? 'here';
  if (what === 'POST join' || what === 'POST sign-in') {
    const input = await read(request);
    if (!input) return reply(400, { result: 'invalid' });
    if (what === 'POST join') {
      const result = await join(db, input, from);
      return typeof result === 'string' ? reply(JOIN_STATUS[result], { result }) : reply(200, { ...result });
    }
    const result = await signIn(db, input, from);
    return typeof result === 'string' ? reply(SIGN_IN_STATUS[result], { result }) : reply(200, { ...result });
  }

  const key = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1] ?? null;
  if (what === 'POST sign-out') {
    await forgetKey(db, key);
    return reply(204);
  }

  const id = await whoIs(db, key);
  if (!id) return reply(401, { result: 'signed-out' });
  if (what === 'GET me') {
    const all = await loadAll(db, id);
    return all ? reply(200, all) : reply(401, { result: 'signed-out' });
  }
  const change = readChange((await read(request)) ?? {});
  if (!change) return reply(400, { result: 'refused' });
  try {
    await saveRows(db, id, change.table, change.rows);
    return reply(204);
  } catch (error) {
    const code = codeOf(error);
    if (!code || !REFUSED.test(code)) throw error;
    return reply(400, { result: 'refused', code });
  }
}

/** Answers one request. Never says more about a failure than that there was one. */
export async function answer(request: Request, db: Database | null): Promise<Response> {
  const phone = request.headers.get('origin') === PHONE;
  if (request.method === 'OPTIONS') {
    const allowed = {
      'Access-Control-Allow-Origin': PHONE,
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'authorization, content-type',
      'Access-Control-Max-Age': '86400',
    };
    return new Response(null, { status: 204, headers: { ...HEADERS, ...(phone ? allowed : {}) } });
  }
  const response = await route(request, db).catch((error: unknown) => {
    console.error('failed', new URL(request.url).pathname, codeOf(error) ?? (error as Error).message);
    return reply(500, { result: 'error' });
  });
  if (phone) response.headers.set('Access-Control-Allow-Origin', PHONE);
  return response;
}
