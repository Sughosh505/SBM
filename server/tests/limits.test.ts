import { afterAll, beforeAll, expect, it } from 'vitest';
import { DB_PORT } from '../../scripts/ports.mjs';
import { ask, newEmail, newPerson, PASSWORD, sql, startServer } from './local';

// These tests change settings and tables that count for everyone, so they have a server to themselves.
let stop: () => void;
beforeAll(async () => {
  stop = await startServer(DB_PORT + 20);
}, 30_000);
afterAll(() => stop());

const settings = (change: string) => sql(`update private.settings set ${change}`);
const said = ({ status, body }: { status: number; body: { result?: string } }) => (status === 200 ? '200' : `${status} ${body.result}`);
const join = async (from: string, email = newEmail('cara')) =>
  said(await ask('join', { headers: { 'x-real-ip': from }, body: { name: 'Cara', email, password: PASSWORD } }));
const signIn = async (email: string, password: string, from: string) =>
  said(await ask('sign-in', { headers: { 'x-real-ip': from }, body: { email, password } }));
const together = async (n: number, work: (i: number) => Promise<string>) =>
  (await Promise.all(Array.from({ length: n }, (_, i) => work(i)))).toSorted();

it('starts with room for six people and ten tries', async () => {
  const [column] = await sql("select string_agg(column_name || '=' || column_default, ' ' order by column_name) as d from information_schema.columns where table_schema = 'private' and table_name = 'settings' and column_name <> 'only_one'");
  expect(column!.d).toBe('places=6 tries=10');
});

it('gives the last place to one person, also when more join together, and leaves nothing of the others', async () => {
  const emails = [newEmail('gina'), newEmail('hal'), newEmail('ida')];
  await settings('places = (select count(*) from public.profiles) + 1');
  expect(await together(3, (i) => join('here', emails[i]))).toEqual(['200', '403 full', '403 full']);
  expect(await join('here')).toBe('403 full');
  expect(await sql('select id from private.accounts where email = any ($1)', [emails])).toHaveLength(1);
  await settings('places = 100000');
});

it('leaves no account behind when the goals cannot be made', async () => {
  const email = newEmail('frank');
  await sql('alter table public.targets add constraint broken check (steps <> 12000) not valid');
  try {
    // The database says no, but not to anything the person typed.
    expect(await join('here', email)).toBe('500 error');
  } finally {
    await sql('alter table public.targets drop constraint broken');
  }
  expect(await sql('select id from private.accounts where email = $1', [email])).toEqual([]);
  expect(await join('here', email)).toBe('200');
});

it('stops guessing one password from many places, also all at once', async () => {
  const { email } = await newPerson('Ivy');
  await settings('tries = 3');
  const answers = await together(6, (i) => signIn(email, `wrong-${i}`, `place-${i}`));
  expect(answers).toEqual(['401 wrong', '401 wrong', '401 wrong', '429 busy', '429 busy', '429 busy']);
  expect(await signIn(email, PASSWORD, 'place-7')).toBe('429 busy');
  // A quarter of an hour later.
  await sql("update private.tries set at = at - interval '16 minutes'");
  expect(await signIn(email, PASSWORD, 'place-7')).toBe('200');
});

it('stops one place from guessing at many people, and nobody else', async () => {
  const { email } = await newPerson('Jon');
  await settings('tries = 3');
  expect(await together(3, () => signIn(newEmail('nobody'), 'wrong', 'one'))).toEqual(['401 wrong', '401 wrong', '401 wrong']);
  expect(await signIn(email, PASSWORD, 'one')).toBe('429 busy');
  expect(await signIn(email, PASSWORD, 'two')).toBe('200');
});

it('starts counting again once someone is in', async () => {
  const { email } = await newPerson('Kay');
  await settings('tries = 3');
  for (let i = 0; i < 2; i++) {
    expect(await together(2, () => signIn(email, 'wrong', 'home'))).toEqual(['401 wrong', '401 wrong']);
    expect(await signIn(email, PASSWORD, 'home')).toBe('200');
  }
});

it('stops one place from filling the database', async () => {
  await settings('tries = 3');
  expect(await together(4, () => join('joiner'))).toEqual(['200', '200', '200', '429 busy']);
  expect(await join('someone else')).toBe('200');
});
