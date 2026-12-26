// Where Vercel comes in. Everything under /api arrives here, see vercel.json.
import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';
import { answer } from '../server/app.ts';
import { overPool } from '../server/database.ts';

// Vercel sets this itself once a database is connected to the project.
const url = process.env.DATABASE_URL;
const pool = url
  ? new Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 10_000, query_timeout: 10_000 })
  : null;
if (pool) {
  // An idle connection that breaks is replaced by the next request.
  pool.on('error', (error) => console.error('connection lost', error.message));
  attachDatabasePool(pool);
}
const database = pool && overPool(pool);

export default { fetch: (request: Request) => answer(request, database) };
