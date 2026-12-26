import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { buildHistory, type History } from '@/domain/history';
import { apply, type Change } from './changes';
import { configured, supabase } from './client';
import { createOutbox, type Outbox, type SendResult } from './outbox';
import { phone } from './phone';
import {
  fromCheckIn,
  fromHealth,
  fromProfile,
  fromTargets,
  fromWeight,
  toCheckIn,
  toHealth,
  toProfile,
  toTargets,
  toWeight,
  type Snapshot,
} from './rows';
import type { Person } from './session';

const PAGE = 1000;

async function everyDay(table: 'checkins' | 'health_days' | 'weights', id: string) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data } = await supabase
      .from(table)
      .select()
      .eq('user_id', id)
      .order('day')
      .range(from, from + PAGE - 1)
      .throwOnError();
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

/** Null for an account that never joined. */
async function load(id: string): Promise<Snapshot | null> {
  const [profile, targets, checkIns, health, weights] = await Promise.all([
    supabase.from('profiles').select().eq('id', id).maybeSingle().throwOnError(),
    supabase.from('targets').select().eq('user_id', id).maybeSingle().throwOnError(),
    everyDay('checkins', id),
    everyDay('health_days', id),
    everyDay('weights', id),
  ]);
  if (!profile.data || !targets.data) return null;
  return {
    profile: toProfile(profile.data),
    targets: toTargets(targets.data),
    checkIns: checkIns.map(toCheckIn),
    health: health.map(toHealth),
    weights: weights.map(toWeight),
  };
}

/** The database will never accept this change. */
export class Refused extends Error {}

async function send(id: string, change: Change): Promise<SendResult> {
  const write = () => {
    switch (change.kind) {
      case 'checkin':
        return supabase.from('checkins').upsert(fromCheckIn(id, change.checkIn));
      case 'weight':
        return supabase.from('weights').upsert(fromWeight(id, change.weight));
      case 'health':
        return supabase.from('health_days').upsert(change.days.map((d) => fromHealth(id, d)));
      case 'targets':
        return supabase.from('targets').update(fromTargets(change.targets)).eq('user_id', id);
      case 'profile':
        return supabase.from('profiles').update(fromProfile(change.patch, new Date())).eq('id', id);
    }
  };
  const { error, status } = await write();
  if (!error) return 'sent';
  // No connection, a session that cannot be renewed yet, or a busy server: try again later.
  if (!status || status === 401 || status === 408 || status === 429 || status >= 500) return 'offline';
  throw new Refused(error.code);
}

const store = configured ? { load, send } : phone;

const cacheKey = (id: string) => `sbm.me.${id}`;
const outboxKey = (id: string) => `sbm.outbox.${id}`;

function readCache(id: string): Snapshot | undefined {
  try {
    return JSON.parse(localStorage.getItem(cacheKey(id)) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

export interface Me extends Snapshot {
  history: History;
  /** Changes still on this phone only. */
  waiting: number;
  save: (change: Change) => Promise<SendResult>;
  /** Sends what is waiting and loads everything again. False when that did not work. */
  refresh: () => Promise<boolean>;
  /** Clears everything kept on this phone, before signing out. */
  forget: () => void;
}

const Context = createContext<Me | null>(null);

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
  stranger: ReactNode;
}

export function MeProvider({ person, children, loading, failed, stranger }: Props) {
  const { id } = person;
  const client = useQueryClient();
  const [outbox] = useState<Outbox>(() => createOutbox(localStorage, outboxKey(id), (c) => store.send(id, c)));
  const waiting = useSyncExternalStore(outbox.subscribe, outbox.waiting);

  const queryKey = useMemo(() => ['me', id], [id]);
  const { data, isError, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const fresh = await store.load(id);
      return fresh && outbox.changes().reduce(apply, fresh);
    },
    initialData: () => readCache(id),
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
    // Without internet it fails at once and says so, where the default would wait in silence.
    networkMode: 'always',
    retry: (failures) => navigator.onLine && failures < 2,
  });

  useEffect(() => {
    if (data) localStorage.setItem(cacheKey(id), JSON.stringify(data));
  }, [data, id]);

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
      await client.cancelQueries({ queryKey });
      outbox.add(change);
      client.setQueryData<Snapshot | null>(queryKey, (s) => s && apply(s, change));
      try {
        return await outbox.flush();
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
    client.removeQueries({ queryKey });
  }, [client, id, outbox, queryKey]);

  const me = useMemo<Me | null>(
    () =>
      data
        ? {
            ...data,
            history: buildHistory({
              checkIns: data.checkIns,
              health: data.health,
              firstDay: data.profile.firstDay,
              targets: data.targets,
            }),
            waiting,
            save,
            refresh,
            forget,
          }
        : null,
    [data, waiting, save, refresh, forget],
  );

  if (me) return <Context value={me}>{children}</Context>;
  if (data === null) return stranger;
  return isError ? failed(() => void refetch()) : loading;
}
