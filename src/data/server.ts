import { Capacitor } from '@capacitor/core';

/** The website has its server at the same address. The Android app's pages live on the phone. */
const BASE = Capacitor.isNativePlatform() ? 'https://sbm-chi.vercel.app/api' : '/api';

/** False in a copy that was put online before it had a database. It can only be tried, see phone.ts. */
export const configured = !import.meta.env.VITE_TRY_OUT;

/** A request that hangs is given up, so a weak connection ends in an answer too. */
const PATIENCE = 15_000;

export interface Answer {
  /** 0 when there was no answer at all. */
  status: number;
  body: Record<string, unknown> | null;
}

/** Asks the server once. Trying again is decided in one place, me.tsx. */
export async function ask(path: string, { key, body }: { key?: string; body?: unknown } = {}): Promise<Answer> {
  try {
    const response = await fetch(`${BASE}/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(key === undefined ? {} : { Authorization: `Bearer ${key}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(PATIENCE),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  } catch {
    return { status: 0, body: null };
  }
}
