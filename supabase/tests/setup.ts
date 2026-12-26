import { spawn } from 'node:child_process';
import type { TestProject } from 'vitest/node';
import { DB_PORT } from '../../scripts/ports.mjs';
import { admin, client, newEmail, PASSWORD, readLocal, sql, type Local } from './local';

declare module 'vitest' {
  export interface ProvidedContext {
    local: Local;
    people: { asha: string; ben: string; stranger: string };
  }
}

/** The real Supabase when it is running. Else a stand-in of its own, so the app's tests can run beside these. */
async function database(): Promise<() => void> {
  const real = await fetch(`http://127.0.0.1:${DB_PORT}/stand-in`).then((r) => !r.ok, () => false);
  if (real) return () => {};
  process.env.SBM_DB_PORT = String(DB_PORT + 10);
  const child = spawn(process.execPath, ['--no-warnings', 'scripts/database.mjs'], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise<void>((ready, failed) => {
    child.stdout.once('data', () => ready());
    child.once('exit', (code) => failed(new Error(`The stand-in database stopped with ${code}`)));
  });
  return () => void child.kill();
}

/** Two people join the real way. A stranger gets an account but never joins. */
export default async function setup(project: TestProject) {
  const stop = await database();
  const local = readLocal();
  const people = { asha: newEmail('asha'), ben: newEmail('ben'), stranger: newEmail('stranger') };
  const join = async (name: string, email: string) => {
    const { data, error } = await client(local).functions.invoke('join', {
      body: { name, email, password: PASSWORD },
    });
    if (error || data.result !== 'ok') throw new Error(`${name} could not join: ${error ?? data.result}`);
  };
  const outside = async () => {
    const { error } = await admin(local).auth.admin.createUser({
      email: people.stranger,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error) throw error;
  };
  await Promise.all([join('Asha', people.asha), join('Ben', people.ben), outside()]);
  project.provide('local', local);
  project.provide('people', people);

  return () => {
    sql("delete from auth.users where email like '%@example.test';");
    stop();
  };
}
