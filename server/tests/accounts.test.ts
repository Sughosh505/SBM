import { describe, expect, it } from 'vitest';
import { ask, newEmail, newPerson, PASSWORD, server, sql, today } from './local';

const join = async (change: Record<string, unknown> = {}) => {
  const { status, body } = await ask('join', { body: { name: 'Cara', email: newEmail('cara'), password: PASSWORD, today: today(), ...change } });
  return status === 200 ? '200' : `${status} ${body.result}`;
};
const signIn = async (email: string, password = PASSWORD) => {
  const { status, body } = await ask('sign-in', { body: { email, password } });
  return status === 200 ? '200' : `${status} ${body.result}`;
};

describe('setting up an account', () => {
  it('makes a profile and goals, and signs in at once', async () => {
    const email = newEmail('dev');
    const { body } = await ask('join', { body: { name: ' Dev ', email: ` ${email.toUpperCase()} `, password: PASSWORD, today: today(1) } });
    expect(body).toEqual({ id: expect.any(String), key: expect.any(String), email });
    const me = (await ask('me', { key: body.key })).body;
    expect(me.profile).toMatchObject({ id: body.id, display_name: 'Dev', first_day: today(1), onboarded_at: null, reminders: {} });
    expect(me.targets).toMatchObject({
      sleep_minutes: 480, steps: 12_000, exercise_days: 4, food_points: 62,
      protein: 3.5, fiber: 3, starch: 3.5, milk: 1, fun: 1, water: 2,
    });
    expect([me.checkins, me.health_days, me.weights]).toEqual([[], [], []]);
  });

  it('does not believe a joining day far from today', async () => {
    const { key } = await newPerson('Dev', { today: '2020-01-01' });
    expect((await ask('me', { key })).body.profile.first_day).toBe(today());
  });

  it('refuses bad input with a reason the app can explain', async () => {
    const taken = (await newPerson('Eva')).email;
    expect(await join({ password: 'short' })).toBe('400 weak-password');
    expect(await join({ password: 'x'.repeat(73) })).toBe('400 weak-password');
    expect(await join({ password: 12_345_678 })).toBe('400 weak-password');
    expect(await join({ email: 'not an email' })).toBe('400 invalid');
    expect(await join({ email: { $ne: '' } })).toBe('400 invalid');
    expect(await join({ name: '  ' })).toBe('400 invalid');
    expect(await join({ name: 'x'.repeat(41) })).toBe('400 invalid');
    expect(await join({ email: taken.toUpperCase() })).toBe('409 email-taken');
  });

  it('leaves no account behind when the goals cannot be made', async () => {
    const email = newEmail('frank');
    await sql('alter table public.targets add constraint broken check (steps <> 12000) not valid');
    try {
      // The database says no, but not to anything the person typed.
      expect(await join({ email })).toBe('500 error');
    } finally {
      await sql('alter table public.targets drop constraint broken');
    }
    expect(await sql('select id from private.accounts where email = $1', [email])).toEqual([]);
    expect(await join({ email })).toBe('200');
  });
});

describe('signing in', () => {
  it('takes the right password only, and does not say which part was wrong', async () => {
    const { email } = await newPerson('Kim');
    expect(await signIn(` ${email.toUpperCase()} `)).toBe('200');
    expect(await signIn(email, 'not-the-password')).toBe('401 wrong');
    expect(await signIn(email, '')).toBe('401 wrong');
    expect(await signIn(newEmail('nobody'))).toBe('401 wrong');
    expect((await ask('sign-in', { body: { email, password: { length: 5 } } })).status).toBe(401);
    expect((await ask('sign-in', { body: {} })).status).toBe(401);
  });

  it('gives every phone a key of its own, and signing out ends only that one', async () => {
    const first = await newPerson('Lea');
    const second = (await ask('sign-in', { body: { email: first.email, password: PASSWORD } })).body;
    expect(second.id).toBe(first.id);
    expect(second.key).not.toBe(first.key);
    expect((await ask('sign-out', { key: first.key, body: {} })).status).toBe(204);
    expect((await ask('me', { key: first.key })).status).toBe(401);
    expect((await ask('me', { key: second.key })).status).toBe(200);
  });

  it('forgets a phone after half a year without use, and not before', async () => {
    const { key, id } = await newPerson('Mia');
    const usedAgo = (days: number) => sql(`update private.sessions set used_at = now() - interval '${days} days' where account = $1`, [id]);
    await usedAgo(179);
    expect((await ask('me', { key })).status).toBe(200);
    // That use counts, so the half year starts again.
    expect(await sql("select 1 from private.sessions where account = $1 and used_at > now() - interval '1 minute'", [id])).toHaveLength(1);
    await usedAgo(181);
    expect((await ask('me', { key })).status).toBe(401);
  });

  it('keeps neither the password nor the key in a form that opens anything', async () => {
    const { key, id } = await newPerson('Nia');
    const [account] = await sql('select a.*, s.key from private.accounts a join private.sessions s on s.account = a.id where a.id = $1', [id]);
    expect(account!.password).toMatch(/^scrypt\.[\w-]{22}\.[\w-]{43}$/);
    expect(JSON.stringify(account)).not.toContain(PASSWORD);
    expect(JSON.stringify(account)).not.toContain(key);
    expect((await ask('me', { key: account!.key })).status).toBe(401);
  });
});

describe('the server itself', () => {
  it('knows its own addresses only', async () => {
    expect(await ask('')).toEqual({ status: 200, body: { result: 'ok' } });
    for (const path of ['nothing', 'join', 'save', 'me/other', '../sql']) expect((await ask(path)).status).toBe(404);
    expect((await ask('me', { body: {} })).status).toBe(404);
  });

  it('does not stumble over anything that is not a proper request', async () => {
    const huge = { name: 'Oli', email: newEmail('oli'), password: PASSWORD, more: 'x'.repeat(200_000) };
    for (const body of ['', '{oops', '[]', 'null', '7', huge]) {
      expect(await ask('join', { body })).toEqual({ status: 400, body: { result: 'invalid' } });
    }
    const { key } = await newPerson('Oli');
    for (const body of ['', '{oops', '[]', 'null']) {
      expect(await ask('save', { key, body })).toEqual({ status: 400, body: { result: 'refused' } });
    }
  });

  it('can be used by the Android app and by no other website', async () => {
    const from = async (origin: string, method = 'OPTIONS') => {
      const response = await fetch(`${server()}/api/me`, { method, headers: { Origin: origin } });
      return [response.status, response.headers.get('access-control-allow-origin'), response.headers.get('access-control-allow-headers')];
    };
    expect(await from('https://localhost')).toEqual([204, 'https://localhost', 'authorization, content-type']);
    expect(await from('https://localhost', 'GET')).toEqual([401, 'https://localhost', null]);
    for (const other of ['https://example.com', 'https://localhost.example.com', 'http://localhost', 'null']) {
      expect(await from(other)).toEqual([204, null, null]);
      expect(await from(other, 'GET')).toEqual([401, null, null]);
    }
  });

  it('says nothing is to be kept on the way', async () => {
    const response = await fetch(`${server()}/api/me`);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
