import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { isNewer } from '@/domain/version';
import { native, Phone } from './phone';

const SITE = 'https://sbm-chi.vercel.app';

/** What scripts/bundle.mjs puts online with every deployment. */
interface Latest {
  version: string;
  file: string;
  checksum: string;
  /** What the pages expect of the app around them. See `level` in phone.ts. */
  level: number;
}

/** Without this within ten seconds the app takes new pages for broken, and goes back to the last ones. */
export const pagesWork = () => void (native && CapacitorUpdater.notifyAppReady().catch(() => {}));

export type Found = 'nothing' | 'pages' | 'app';

/** "app" means that the newest pages need a newer app, which has to be installed by hand. */
async function look(): Promise<Found> {
  const answer = await fetch(`${SITE}/updates/latest.json`, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  if (!answer.ok) return 'nothing';
  const latest = (await answer.json()) as Latest;
  if (!isNewer(latest.version, import.meta.env.VITE_VERSION)) return 'nothing';
  if (latest.level > (await Phone.info()).level) return 'app';
  if ((await CapacitorUpdater.getNextBundle())?.version === latest.version) return 'pages';
  const same = (await CapacitorUpdater.list()).bundles.find((b) => b.version === latest.version);
  // These did not start before. The next version may.
  if (same?.status === 'error') return 'nothing';
  const ready = same && same.status !== 'downloading' ? same : await CapacitorUpdater.download({ url: SITE + latest.file, version: latest.version, checksum: latest.checksum });
  await CapacitorUpdater.next({ id: ready.id });
  return 'pages';
}

let found: Found = 'nothing';
const waiting = new Set<() => void>();

/**
 * Looks for newer pages and fetches them. They are put in place once someone leaves the app, and are
 * there when it is opened again.
 */
async function lookForUpdate(): Promise<void> {
  found = await look();
  for (const tell of waiting) tell();
}

/** What the last look came to, for `useSyncExternalStore`. */
export const lastFound = () => found;
export const onFound = (tell: () => void) => {
  waiting.add(tell);
  return () => void waiting.delete(tell);
};

/** After a look that failed, such as on a phone that is not online yet, the next one comes this much later. */
const FIRST_WAIT = 5_000;
const LONGEST_WAIT = 300_000;

/** Looks whenever the app is opened, and again until one look has worked. */
export function keepLooking() {
  let wait = FIRST_WAIT;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  const go = async () => {
    clearTimeout(timer);
    if (busy || document.visibilityState !== 'visible') return;
    busy = true;
    try {
      await lookForUpdate();
      wait = FIRST_WAIT;
    } catch {
      timer = setTimeout(go, wait);
      wait = Math.min(LONGEST_WAIT, wait * 2);
    }
    busy = false;
  };
  void go();
  document.addEventListener('visibilitychange', go);
  window.addEventListener('online', go);
}
