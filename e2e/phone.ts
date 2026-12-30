import type { Page } from '@playwright/test';
import { TEST_PORT } from '../scripts/ports.mjs';

/** What the pretend phone knows. Tests read it, and change it like someone in Android's settings. */
export interface PretendPhone {
  notifications: 'granted' | 'denied' | 'prompt';
  /** What Android's question is answered with. */
  answers: { notifications: boolean; steps: boolean; sleep: boolean; workouts: boolean };
  exactAlarms: boolean;
  batteryFree: boolean;
  maker: string;
  fontScale: number;
  level: number;
  health: { available: 'yes' | 'install' | 'no'; steps: boolean; sleep: boolean; workouts: boolean; fails: boolean };
  data: { steps: { day: string; steps: number }[]; sleep: { start: number; end: number }[]; workouts?: { kind: number; start: number; end: number }[] };
  /** Notifications that wait, by their number. */
  alarms: Record<string, { id: number; title: string; body: string; at: string; exact: boolean; route: string }>;
  /** Every call in order, such as "Phone.freeBattery". */
  calls: string[];
  bundles: { id: string; version: string; status: string }[];
  next: string | null;
}

export const PHONE: PretendPhone = {
  notifications: 'granted',
  answers: { notifications: true, steps: true, sleep: true, workouts: true },
  exactAlarms: true,
  batteryFree: true,
  maker: 'google',
  fontScale: 1,
  level: 2,
  health: { available: 'yes', steps: true, sleep: true, workouts: true, fails: false },
  data: { steps: [], sleep: [] },
  alarms: {},
  calls: [],
  bundles: [],
  next: null,
};

/**
 * Makes the page believe that it runs inside the Android app: the same bridge, with a pretend phone
 * behind it. The real parts are Kotlin and are tested on an emulator. Call it before `enter`.
 */
export async function onPhone(page: Page, change: Partial<PretendPhone> = {}, latest?: object) {
  // The app asks the live address. Here that is the test server.
  await page.route('https://sbm-chi.vercel.app/**', async (route) => {
    const url = new URL(route.request().url());
    const headers = { 'Access-Control-Allow-Origin': '*' };
    if (url.pathname.startsWith('/updates/')) return route.fulfill(latest ? { json: latest, headers } : { status: 404, headers });
    try {
      const answer = await route.fetch({ url: `http://localhost:${TEST_PORT}${url.pathname}` });
      await route.fulfill({ response: answer, headers: { ...answer.headers(), ...headers } });
    } catch (error) {
      // A test may end while something is still on its way.
      if (!/disposed|closed|ended/.test(String(error))) throw error;
    }
  });
  await page.addInitScript((start: PretendPhone) => {
    const kept = localStorage.getItem('test.phone');
    const p: PretendPhone = kept ? JSON.parse(kept) : start;
    const keep = () => localStorage.setItem('test.phone', JSON.stringify(p));
    const listeners: Record<string, (data: unknown) => void> = {};
    const link = () => ({ available: p.health.available, steps: p.health.steps, sleep: p.health.sleep, workouts: p.health.workouts });
    const info = () => ({ level: p.level, maker: p.maker, fontScale: p.fontScale, batteryFree: p.batteryFree });
    const exact = () => ({ exact_alarm: p.exactAlarms ? 'granted' : 'denied' });

    const plugins: Record<string, Record<string, (o: any) => unknown>> = {
      App: { minimizeApp: () => {} },
      SplashScreen: { hide: () => {} },
      Haptics: { impact: () => {}, notification: () => {}, selectionStart: () => {}, selectionChanged: () => {}, selectionEnd: () => {} },
      Preferences: {
        get: ({ key }) => ({ value: localStorage.getItem(`CapacitorStorage.${key}`) }),
        set: ({ key, value }) => localStorage.setItem(`CapacitorStorage.${key}`, value),
        remove: ({ key }) => localStorage.removeItem(`CapacitorStorage.${key}`),
      },
      Phone: {
        info,
        freeBattery: () => ((p.batteryFree = true), info()),
        openSettings: () => {},
      },
      Health: {
        status: link,
        connect: () => {
          p.health.steps ||= p.answers.steps;
          p.health.sleep ||= p.answers.sleep;
          p.health.workouts ||= p.answers.workouts;
          return link();
        },
        read: ({ days }) => {
          if (p.health.fails) throw new Error('Health Connect is busy');
          // As the real one does: nothing from before the first day, and sleep from the day before it.
          const from = new Date();
          from.setHours(0, 0, 0, 0);
          from.setDate(from.getDate() - days + 1);
          const first = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
          const morning = from.getTime();
          const nights = from.setDate(from.getDate() - 1);
          return {
            steps: p.health.steps ? p.data.steps.filter((s) => s.day >= first) : [],
            sleep: p.health.sleep ? p.data.sleep.filter((s) => s.start >= nights) : [],
            ...(p.health.workouts && { workouts: (p.data.workouts ?? []).filter((s) => s.start >= morning) }),
          };
        },
        open: () => {},
      },
      CapacitorUpdater: {
        notifyAppReady: () => ({}),
        getNextBundle: () => p.bundles.find((b) => b.id === p.next) ?? null,
        list: () => ({ bundles: p.bundles }),
        download: ({ version }) => {
          const bundle = { id: `b${p.bundles.length}`, version, status: 'success' };
          p.bundles.push(bundle);
          return bundle;
        },
        next: ({ id }) => ((p.next = id), {}),
      },
      LocalNotifications: {
        checkPermissions: () => ({ display: p.notifications }),
        requestPermissions: () => {
          if (p.notifications === 'prompt') p.notifications = p.answers.notifications ? 'granted' : 'denied';
          return { display: p.notifications };
        },
        checkExactNotificationSetting: exact,
        createChannel: () => {},
        // As the real one does: the time comes back in Java's words, which are no use to anyone.
        getPending: () => ({
          notifications: Object.values(p.alarms).map((a) => ({
            id: a.id, title: a.title, body: a.body, schedule: { at: 'Sat Dec 26 20:30:00 IST 2026' }, extra: { route: a.route, at: new Date(a.at).getTime() },
          })),
        }),
        schedule: ({ notifications }) => {
          if (p.notifications !== 'granted') throw new Error('not allowed');
          for (const n of notifications) {
            p.alarms[n.id] = { id: n.id, title: n.title, body: n.body, at: new Date(n.schedule.at).toISOString(), exact: n.isExactNotification, route: n.extra.route };
          }
          return { notifications };
        },
        cancel: ({ notifications }) => {
          for (const { id } of notifications) delete p.alarms[id];
        },
        removeAllDeliveredNotifications: () => {},
      },
    };

    const w = window as any;
    w.phone = p;
    w.tell = (event: string, data: unknown) => listeners[event]?.(data);
    w.androidBridge = {};
    w.Capacitor = {
      PluginHeaders: Object.entries(plugins).map(([name, methods]) => ({
        name,
        methods: [
          ...Object.keys(methods).map((m) => ({ name: m, rtype: 'promise' })),
          { name: 'addListener', rtype: 'callback' },
          { name: 'removeListener', rtype: 'promise' },
        ],
      })),
      nativePromise: async (plugin: string, method: string, options: unknown) => {
        // Across the real bridge everything travels as text.
        const sent = JSON.parse(JSON.stringify(options ?? {}));
        p.calls.push(`${plugin}.${method}`);
        const answer = await plugins[plugin]![method]!(sent);
        keep();
        return JSON.parse(JSON.stringify(answer ?? null));
      },
      nativeCallback: async (_plugin: string, _method: string, { eventName }: { eventName: string }, callback: (data: unknown) => void) => {
        listeners[eventName] = callback;
        return eventName;
      },
    };
  }, { ...PHONE, ...change });
}

export const phoneOf = (page: Page) => page.evaluate(() => (window as any).phone as PretendPhone);
/** Something changes on the phone while SBM is not on screen, then it comes back. */
export const comeBack = (page: Page, change: Partial<PretendPhone> = {}) =>
  page.evaluate((c) => {
    Object.assign((window as any).phone, c);
    document.dispatchEvent(new Event('visibilitychange'));
  }, change);
export const tell = (page: Page, event: string, data: unknown = {}) =>
  page.evaluate(([e, d]) => (window as any).tell(e, d), [event, data] as const);
