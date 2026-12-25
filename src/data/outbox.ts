import { combine, keyOf, type Change } from './changes';

export type SendResult = 'sent' | 'offline';
export type Send = (change: Change) => Promise<SendResult>;
type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface Entry {
  change: Change;
  /** Goes up with every edit, so an edit made while sending is not lost. */
  n: number;
}

/**
 * Changes on their way to the database. Each one is written to the phone first, so a check-in made
 * without internet, or cut off by closing the app, is sent the next time there is a connection.
 */
export function createOutbox(shelf: Shelf, name: string, send: Send) {
  const entries = new Map<string, Entry>(read());
  const listeners = new Set<() => void>();
  let counter = Math.max(0, ...[...entries.values()].map((e) => e.n));
  let running: Promise<SendResult> | null = null;

  function read(): [string, Entry][] {
    try {
      return JSON.parse(shelf.getItem(name) ?? '[]');
    } catch {
      return [];
    }
  }
  function changed() {
    if (entries.size) shelf.setItem(name, JSON.stringify([...entries]));
    else shelf.removeItem(name);
    for (const listener of listeners) listener();
  }

  async function run(): Promise<SendResult> {
    let refused: unknown = null;
    for (;;) {
      const next = entries.entries().next();
      if (next.done) break;
      const [key, { change, n }] = next.value;
      try {
        if ((await send(change)) === 'offline') return 'offline';
      } catch (error) {
        // The database said no, and would say no again. Drop it and tell whoever is waiting.
        refused = error;
      }
      if (entries.get(key)?.n === n) entries.delete(key);
      changed();
    }
    if (refused) throw refused;
    return 'sent';
  }

  /** Sends everything that is waiting. Calls made meanwhile share the same run. */
  const flush = (): Promise<SendResult> => {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  };

  return {
    flush,
    add(change: Change) {
      const key = keyOf(change);
      entries.set(key, { change: combine(entries.get(key)?.change, change), n: ++counter });
      changed();
    },
    waiting: () => entries.size,
    changes: () => [...entries.values()].map((e) => e.change),
    clear() {
      entries.clear();
      changed();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
