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

/**
 * Looks for newer pages and fetches them. They are used the next time the app starts, or while nobody
 * is looking at it. "app" means that they need a newer app, which has to be installed by hand.
 */
export async function lookForUpdate(): Promise<Found> {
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
