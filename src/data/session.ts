import { useSyncExternalStore } from 'react';
import { supabase } from './client';

export interface Person {
  id: string;
  email: string;
}

const KEY = 'sbm.person';
const listeners = new Set<() => void>();
let person: Person | null = read();

function read(): Person | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function set(next: Person | null) {
  if (next?.id === person?.id && next?.email === person?.email) return;
  person = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  for (const listener of listeners) listener();
}

/**
 * Who uses this phone. It is remembered separately from the session, because without internet the
 * session cannot always be renewed, and that must not look like being signed out.
 */
export function startSession(): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (session?.user) set({ id: session.user.id, email: session.user.email ?? '' });
    else if (event === 'SIGNED_OUT') set(null);
    else if (event === 'INITIAL_SESSION' && person) {
      // Outside this callback, or the client would wait for itself.
      setTimeout(async () => {
        const { data: now, error } = await supabase.auth.getSession();
        if (!error && !now.session && navigator.onLine) set(null);
      });
    }
  });
  return () => data.subscription.unsubscribe();
}

/** For a copy without a database: someone who exists on this phone only. */
export function tryOut(prepare: (id: string) => void) {
  const id = 'phone';
  prepare(id);
  set({ id, email: '' });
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

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (!error) return 'ok';
  if (error.code === 'invalid_credentials') return 'wrong';
  if (error.status === 429) return 'busy';
  return error.status ? 'error' : 'offline';
}

export type JoinResult =
  | 'ok'
  | 'full'
  | 'email-taken'
  | 'weak-password'
  | 'invalid'
  | 'offline'
  | 'error';

export async function join(input: {
  name: string;
  email: string;
  password: string;
  today: string;
}): Promise<JoinResult> {
  const { data, error } = await supabase.functions.invoke('join', { body: input });
  if (!error) return data.result as JoinResult;
  const response = (error as { context?: unknown }).context;
  if (!(response instanceof Response)) return 'offline';
  const body = (await response.json().catch(() => null)) as { result?: JoinResult } | null;
  return body?.result ?? 'error';
}

/** Signs out on this phone only. */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  set(null);
}
