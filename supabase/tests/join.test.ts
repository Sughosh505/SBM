import { beforeEach, expect, inject, it } from 'vitest';
import { admin, client, FAMILY_CODE, newEmail, PASSWORD, signIn, sql, today } from './local';

const local = inject('local');
const join = async (change: Record<string, unknown> = {}) => {
  const response = await fetch(`${local.url}/functions/v1/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: local.publishable },
    body: JSON.stringify({ code: FAMILY_CODE, name: 'Cara', email: newEmail('cara'), password: PASSWORD, ...change }),
  });
  return `${response.status} ${(await response.json()).result}`;
};

beforeEach(() => {
  sql('delete from private.wrong_codes;');
});

it('lets someone with the code in, however they type it', async () => {
  const email = newEmail('dev');
  expect(await join({ email: ` ${email.toUpperCase()} `, code: 'Local-Test-Code', today: today(1) })).toBe('200 ok');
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
  expect(await join({ code: 'WRONG-CODE-0000' })).toBe('403 wrong-code');
  expect(await join({ password: 'short' })).toBe('400 weak-password');
  expect(await join({ email: 'not an email' })).toBe('400 invalid');
  expect(await join({ name: '  ' })).toBe('400 invalid');
  expect(await join({ email: inject('people').asha })).toBe('409 email-taken');
});

it('makes no account when the code is wrong', async () => {
  const email = newEmail('eve');
  await join({ email, code: 'WRONG-CODE-0000' });
  expect(sql(`select count(*) from auth.users where email = '${email}'`)).toBe('0');
});

it('locks after ten wrong tries, even sent together, and opens again after an hour', async () => {
  const answers = await Promise.all(Array.from({ length: 14 }, () => join({ code: 'WRONG-CODE-0000' })));
  expect(answers.filter((a) => a === '403 wrong-code')).toHaveLength(10);
  expect(answers.filter((a) => a === '429 locked')).toHaveLength(4);
  expect(await join()).toBe('429 locked');
  sql("update private.wrong_codes set at = now() - interval '61 minutes';");
  expect(await join()).toBe('200 ok');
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
  expect(client(local)).toBeTruthy();
});
