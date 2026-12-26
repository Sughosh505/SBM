// The server with a database of its own, for this computer and for the tests:
//   npm run db
// It answers /api with exactly the code that runs on Vercel. The database is a real Postgres inside
// this process, built from the same migrations, and gone when it stops. GitHub sets DATABASE_URL and
// runs the same tests against a Postgres on the network, through the same driver as on Vercel.
import { createServer } from 'node:http';
import { answer } from '../server/app.ts';
import { asPerson, overPool } from '../server/database.ts';
import { migrate } from './migrate.mjs';
import { DB_PORT } from './ports.mjs';

const PORT = Number(process.env.SBM_DB_PORT ?? DB_PORT);

/** On the live database the owner is no superuser either, so neither is it here. */
const OWNER = 'create role sbm_owner createrole; alter schema public owner to sbm_owner; grant create on database postgres to sbm_owner; set session authorization sbm_owner';

async function inside() {
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = await PGlite.create();
  await lite.exec(OWNER);
  return {
    transaction: (work) =>
      lite.transaction((tx) => work({ query: (sql, values) => (values ? tx.query(sql, values) : tx.exec(sql).then((r) => r.at(-1))) })),
  };
}

async function onNetwork(url) {
  // The tests can run any SQL through this program, so it never goes near a database that is not here.
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('Only for a database on this computer');
  const { Client, Pool } = await import('pg');
  const own = new URL(url);
  own.pathname = `/sbm_${process.pid}_${Date.now()}`;
  const client = new Client({ connectionString: url });
  await client.connect();
  await client.query(`create database ${own.pathname.slice(1)}`);
  await client.end();
  return overPool(new Pool({ connectionString: own.href, max: 10 }));
}

const db = process.env.DATABASE_URL ? await onNetwork(process.env.DATABASE_URL) : await inside();
await db.transaction(async (c) => {
  await migrate(c.query);
  // Nearly every test makes a person of its own.
  await c.query('update private.settings set places = 100000, tries = 100000');
});

/** For the tests: runs SQL as the owner, or as a person the way the server does. Answers with the rows. */
async function runSql(request) {
  const { text, values = [], as, rows } = await request.json();
  const run = (c) => c.query(rows ? `with answer as (${text}) select coalesce(json_agg(answer), '[]') as rows from answer` : text, rows || values.length ? values : undefined);
  try {
    const result = await (as === undefined ? db.transaction(run) : asPerson(db, as, run));
    return Response.json(rows ? result.rows[0].rows : []);
  } catch (error) {
    return Response.json({ code: error.code, message: error.message }, { status: 400 });
  }
}

const server = createServer(async (req, res) => {
  const parts = [];
  for await (const part of req) parts.push(part);
  const request = new Request(`http://127.0.0.1:${PORT}${req.url}`, {
    method: req.method,
    headers: Object.entries(req.headers).map(([k, v]) => [k, String(v)]),
    body: parts.length ? Buffer.concat(parts) : undefined,
  });
  const response = req.url === '/sql' && req.method === 'POST' ? await runSql(request) : await answer(request, db);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
server.listen(PORT, '127.0.0.1', () => console.log(`SBM's server on http://127.0.0.1:${PORT}. Everything in it is gone when it stops.`));
