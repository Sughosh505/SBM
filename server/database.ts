import type { Pool } from 'pg';

/** One conversation with the database. Everything in it happens, or nothing does. */
export interface Connection {
  query: <Row = Record<string, unknown>>(sql: string, values?: unknown[]) => Promise<{ rows: Row[] }>;
}

export interface Database {
  transaction: <T>(work: (c: Connection) => Promise<T>) => Promise<T>;
}

/** A Postgres on the network, as on Vercel and in GitHub's tests. */
export const overPool = (pool: Pool): Database => ({
  async transaction(work) {
    const client = await pool.connect();
    const c: Connection = { query: (sql, values) => client.query(sql, values) as never };
    try {
      await client.query('begin');
      const result = await work(c);
      await client.query('commit');
      client.release();
      return result;
    } catch (error) {
      // A connection that cannot even roll back is broken, and is thrown away.
      await client.query('rollback').then(
        () => client.release(),
        () => client.release(true),
      );
      throw error;
    }
  },
});

/** Runs as this person: the database itself then hides everyone else's rows. */
export const asPerson = <T>(db: Database, id: string, work: (c: Connection) => Promise<T>): Promise<T> =>
  db.transaction(async (c) => {
    await c.query("select set_config('sbm.person', $1, true)", [id]);
    await c.query('set local role person');
    return work(c);
  });

/** The five-letter code Postgres gives an error, if it is one of its own. */
export const codeOf = (error: unknown): string | undefined => (error as { code?: string } | null)?.code;
