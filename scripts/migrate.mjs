// Brings a database up to date with server/migrations, all or nothing. Vercel runs this before each
// build of the live app, so a build whose tables could not be made never goes online.
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const folder = new URL('../server/migrations/', import.meta.url);

/** Inside a transaction of the caller. `query(sql)` may hold several statements, `query(sql, values)` one. */
export async function migrate(query) {
  await query('select pg_advisory_xact_lock(727003)', []);
  await query(`create schema if not exists private;
    create table if not exists private.migrations (name text primary key, at timestamptz not null default now());`);
  const done = new Set((await query('select name from private.migrations', [])).rows.map((r) => r.name));
  const missing = readdirSync(folder).filter((name) => name.endsWith('.sql') && !done.has(name)).toSorted();
  for (const name of missing) {
    await query(readFileSync(new URL(name, folder), 'utf8'));
    await query('insert into private.migrations (name) values ($1)', [name]);
  }
  return missing;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  // The direct address: the shared one is for many short requests, not for changing tables.
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    console.log('No database is connected, so there are no tables to bring up to date.');
  } else {
    const { default: pg } = await import('pg');
    const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 20_000 });
    await client.connect();
    try {
      await client.query('begin');
      const added = await migrate((sql, values) => client.query(sql, values));
      await client.query('commit');
      console.log(added.length ? `Tables brought up to date: ${added.join(', ')}` : 'The tables are up to date.');
    } finally {
      await client.end();
    }
  }
}
