import { Preferences } from '@capacitor/preferences';
import { useSyncExternalStore } from 'react';
import { ask, configured, type Answer } from './server';

export interface Person {
  id: string;
  email: string;
}

/** A person, and the key that shows the server it is them. */
interface Session extends Person {
  key: string;
}

const PERSON = 'sbm.person';
/** Android's own settings storage, so signing in lasts until the app is removed. */
const SESSION = 'sbm.session';

const parse = (text: string | null) => {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
};

const listeners = new Set<() => void>();
/** Kept a second time where it can be read at once, so the first picture is the right one. */
let person: Person | null = parse(localStorage.getItem(PERSON));
let session: Promise<Session | null> = Promise.resolve(null);

function show(next: Person | null) {
  if (next?.id === person?.id && next?.email === person?.email) return;
  person = next;
  if (next) localStorage.setItem(PERSON, JSON.stringify(next));
  else localStorage.removeItem(PERSON);
  for (const listener of listeners) listener();
}

async function remember(next: Session | null) {
  session = Promise.resolve(next);
  if (next) await Preferences.set({ key: SESSION, value: JSON.stringify(next) });
  else await Preferences.remove({ key: SESSION });
  show(next && { id: next.id, email: next.email });
}

/** Finds out who uses this phone. No internet needed. */
export function startSession() {
  session = Preferences.get({ key: SESSION }).then(({ value }) => {
    const saved: Session | null = parse(value);
    show(saved && { id: saved.id, email: saved.email });
    return saved;
  });
}

/**
 * Asks the server something as the person who is signed in. When it no longer knows this phone, they
 * have to sign in again. What was not sent yet stays on the phone, and goes out after that.
 */
export async function askAsMe(path: string, body?: unknown): Promise<Answer> {
  const mine = await session;
  if (!mine) return { status: 401, body: null };
  const answer = await ask(path, { key: mine.key, body });
  if (answer.status === 401 && (await session)?.key === mine.key) await remember(null);
  return answer;
}

/** For a copy without a database: someone who exists on this phone only. */
export function tryOut(prepare: (id: string) => void) {
  const id = 'phone';
  prepare(id);
  show({ id, email: '' });
}

export const usePerson = (): Person | null =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => person,
  );

export type SignInResult = 'ok' | 'wrong' | 'offline' | 'busy' | 'error';
export type JoinResult = 'ok' | 'full' | 'email-taken' | 'weak-password' | 'invalid' | 'offline' | 'busy' | 'error';

/** What the server says instead of letting someone in. Everything else is a fault on our side. */
const REASONS = new Set<unknown>(['wrong', 'busy', 'full', 'email-taken', 'weak-password', 'invalid']);

async function comeIn<Result>({ status, body }: Answer): Promise<Result | 'ok' | 'offline' | 'error'> {
  if (status === 0) return 'offline';
  if (status !== 200) return REASONS.has(body?.result) ? (body!.result as Result) : 'error';
  await remember(body as unknown as Session);
  return 'ok';
}

export const signIn = async (email: string, password: string): Promise<SignInResult> =>
  comeIn(await ask('sign-in', { body: { email, password } }));

export const join = async (input: { name: string; email: string; password: string; today: string }): Promise<JoinResult> =>
  comeIn(await ask('join', { body: input }));

/** Signs out on this phone only. */
export async function signOut(): Promise<void> {
  const mine = await session;
  // Without internet the server hears nothing, and forgets this phone by itself after half a year.
  if (configured && mine) void ask('sign-out', { key: mine.key, body: {} });
  await remember(null);
}
