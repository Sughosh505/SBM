import type { TestProject } from 'vitest/node';
import { admin, client, FAMILY_CODE, newEmail, PASSWORD, readLocal, sql, type Local } from './local';

declare module 'vitest' {
  export interface ProvidedContext {
    local: Local;
    people: { asha: string; ben: string; stranger: string };
  }
}

/** Two people join the real way. A stranger gets an account but never joins. */
export default async function setup(project: TestProject) {
  const local = readLocal();
  sql('delete from private.wrong_codes;');
  const people = { asha: newEmail('asha'), ben: newEmail('ben'), stranger: newEmail('stranger') };
  const join = async (name: string, email: string) => {
    const { data, error } = await client(local).functions.invoke('join', {
      body: { code: FAMILY_CODE, name, email, password: PASSWORD },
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
    sql("delete from auth.users where email like '%@example.test'; delete from private.wrong_codes;");
  };
}
