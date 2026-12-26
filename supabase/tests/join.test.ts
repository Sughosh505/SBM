import { expect, inject, it } from 'vitest';
import { admin, newEmail, PASSWORD, signIn, sql, today } from './local';

const local = inject('local');
const join = async (change: Record<string, unknown> = {}) => {
  const response = await fetch(`${local.url}/functions/v1/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: local.publishable },
    body: JSON.stringify({ name: 'Cara', email: newEmail('cara'), password: PASSWORD, ...change }),
  });
  return `${response.status} ${(await response.json()).result}`;
};

it('makes an account that works at once', async () => {
  const email = newEmail('dev');
  expect(await join({ email: ` ${email.toUpperCase()} `, today: today(1) })).toBe('200 ok');
  const { db } = await signIn(local, email);
  const { data } = await db.from('profiles').select('display_name, first_day').single();
  expect(data).toEqual({ display_name: 'Cara', first_day: today(1) });
});

it('does not believe a joining day far from today', async () => {
  const email = newEmail('dev');
  expect(await join({ email, today: '2020-01-01' })).toBe('200 ok');
  const { db } = await signIn(local, email);
  expect((await db.from('profiles').select('first_day').single()).data!.first_day).toBe(today());
});

it('refuses bad input with a reason the app can explain', async () => {
  expect(await join({ password: 'short' })).toBe('400 weak-password');
  expect(await join({ email: 'not an email' })).toBe('400 invalid');
  expect(await join({ name: '  ' })).toBe('400 invalid');
  expect(await join({ email: inject('people').asha })).toBe('409 email-taken');
});

it('gives the last place to one person, also when two join together, and leaves nothing of the other', async () => {
  const emails = [newEmail('gina'), newEmail('hal')];
  sql('update private.room set places = (select count(*) from public.profiles) + 1;');
  try {
    const answers = await Promise.all(emails.map((email) => join({ email })));
    expect(answers.toSorted()).toEqual(['200 ok', '403 full']);
    expect(await join()).toBe('403 full');
  } finally {
    sql('update private.room set places = 100000;');
  }
  expect(sql(`select count(*) from auth.users where email in ('${emails.join("', '")}')`)).toBe('1');
});

it('leaves no account behind when the profile cannot be made', async () => {
  const email = newEmail('frank');
  sql("alter table public.targets add constraint broken check (steps <> 12000) not valid;");
  try {
    expect(await join({ email })).toBe('500 error');
  } finally {
    sql('alter table public.targets drop constraint broken;');
  }
  const { data } = await admin(local).auth.admin.listUsers({ perPage: 1000 });
  expect(data.users.some((u) => u.email === email)).toBe(false);
});
