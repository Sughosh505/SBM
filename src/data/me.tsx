import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { buildHistory, type History } from '@/domain/history';
import { apply, type Change } from './changes';
import { createOutbox, type Outbox, type SendResult } from './outbox';
import { phone } from './phone';
import {
  fromCheckIn,
  fromHealth,
  fromMeal,
  fromProfile,
  fromTargets,
  fromWeight,
  toCheckIn,
  toHealth,
  toMeal,
  toProfile,
  toTargets,
  toWeight,
  type Snapshot,
} from './rows';
import { configured } from './server';
import { askAsMe, type Person } from './session';

type Rows = Record<string, unknown>[];

async function load(): Promise<Snapshot> {
  const { status, body } = await askAsMe('me');
  if (status !== 200 || !body) throw new Error(`Not loaded: ${status}`);
  return {
    profile: toProfile(body.profile as Rows[number]),
    targets: toTargets(body.targets as Rows[number]),
    checkIns: (body.checkins as Rows).map(toCheckIn),
    health: (body.health_days as Rows).map(toHealth),
    weights: (body.weights as Rows).map(toWeight),
    meals: (body.meals as Rows).map(toMeal),
  };
}

/** The database will never accept this change. */
export class Refused extends Error {}

function rowsOf(change: Change): { table: string; rows: Rows } {
  switch (change.kind) {
    case 'checkin':
      return { table: 'checkins', rows: [fromCheckIn(change.checkIn)] };
    case 'weight':
      return { table: 'weights', rows: [fromWeight(change.weight)] };
    case 'meal':
      return { table: 'meals', rows: [fromMeal(change.meal)] };
    case 'health':
      return { table: 'health_days', rows: change.days.map(fromHealth) };
    case 'targets':
      return { table: 'targets', rows: [fromTargets(change.targets)] };
    case 'profile':
      return { table: 'profiles', rows: [fromProfile(change.patch, new Date())] };
  }
}

async function send(change: Change): Promise<SendResult> {
  const { status, body } = await askAsMe('save', rowsOf(change));
  if (status === 204) return 'sent';
  if (body?.result === 'refused') throw new Refused(String(body.code));
  // No connection, signed out meanwhile, or a server with a problem: it stays here and goes out later.
  return 'offline';
}

const store = configured ? { load, send } : phone;

const cacheKey = (id: string) => `sbm.me.${id}`;
const outboxKey = (id: string) => `sbm.outbox.${id}`;
/** The badges this person has already looked at. */
export const badgesKey = (id: string) => `sbm.badges.${id}`;

function readCache(id: string): Snapshot | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey(id)) ?? 'null');
    // A copy from before there were meals has none.
    return saved ? { meals: [], ...saved } : undefined;
  } catch {
    return undefined;
  }
}

export interface Me extends Snapshot {
  history: History;
  save: (change: Change) => Promise<SendResult>;
  /** Sends what is waiting and loads everything again. False when that did not work. */
  refresh: () => Promise<boolean>;
  /** Clears everything kept on this phone, before signing out. */
  forget: () => void;
}

const Context = createContext<Me | null>(null);
/** Apart from the rest, because it changes twice with every step that is sent. */
const WaitingContext = createContext(0);

/** How many changes are still on this phone only. */
export const useWaiting = (): number => useContext(WaitingContext);

export function useMe(): Me {
  const me = useContext(Context);
  if (!me) throw new Error('useMe needs MeProvider');
  return me;
}

interface Props {
  person: Person;
  children: ReactNode;
  loading: ReactNode;
  failed: (retry: () => void) => ReactNode;
}

export function MeProvider({ person, children, loading, failed }: Props) {
  const { id } = person;
  const client = useQueryClient();
  const [outbox] = useState<Outbox>(() => createOutbox(localStorage, outboxKey(id), store.send));
  const waiting = useSyncExternalStore(outbox.subscribe, outbox.waiting);

  const queryKey = useMemo(() => ['me', id], [id]);
  const [kept] = useState(() => readCache(id));
  const { data, isError, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const fresh = await store.load();
      return outbox.changes().reduce(apply, fresh);
    },
    initialData: kept,
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
    // Without internet it fails at once and says so, where the default would wait in silence.
    networkMode: 'always',
    retry: (failures) => navigator.onLine && failures < 2,
  });

  useEffect(() => {
    if (data && data !== kept) localStorage.setItem(cacheKey(id), JSON.stringify(data));
  }, [data, kept, id]);

  // Send what is waiting whenever there may be a connection again.
  useEffect(() => {
    const go = () => {
      if (outbox.waiting() && document.visibilityState === 'visible') outbox.flush().catch(() => refetch());
    };
    go();
    window.addEventListener('online', go);
    document.addEventListener('visibilitychange', go);
    const timer = setInterval(go, 30_000);
    return () => {
      window.removeEventListener('online', go);
      document.removeEventListener('visibilitychange', go);
      clearInterval(timer);
    };
  }, [outbox, refetch]);

  const save = useCallback(
    async (change: Change) => {
      const cut = client.isFetching({ queryKey }) > 0;
      await client.cancelQueries({ queryKey });
      outbox.add(change);
      client.setQueryData<Snapshot>(queryKey, (s) => s && apply(s, change));
      try {
        const sent = await outbox.flush();
        // What was stopped above still has to arrive. Otherwise the phone already knows everything.
        if (cut) void refetch();
        return sent;
      } catch (error) {
        await refetch();
        throw error;
      }
    },
    [client, outbox, queryKey, refetch],
  );

  const refresh = useCallback(async () => {
    await outbox.flush().catch(() => {});
    return !(await refetch()).isError;
  }, [outbox, refetch]);

  const forget = useCallback(() => {
    outbox.clear();
    localStorage.removeItem(cacheKey(id));
    localStorage.removeItem(badgesKey(id));
    client.removeQueries({ queryKey });
  }, [client, id, outbox, queryKey]);

  const { checkIns, health, meals, targets } = data ?? {};
  const firstDay = data?.profile.firstDay;
  const history = useMemo(
    () => (checkIns && health && targets && firstDay ? buildHistory({ checkIns, health, meals, targets, firstDay }) : null),
    [checkIns, health, meals, targets, firstDay],
  );
  const me = useMemo<Me | null>(() => (data && history ? { ...data, history, save, refresh, forget } : null), [data, history, save, refresh, forget]);

  if (me) {
    return (
      <Context value={me}>
        <WaitingContext value={waiting}>{children}</WaitingContext>
      </Context>
    );
  }
  return isError ? failed(() => void refetch()) : loading;
}
