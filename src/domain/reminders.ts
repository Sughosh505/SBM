import { addDays, at, diffDays, OPEN_HOUR, openDay, toDay, weekday, type Day } from './day';

export const REMINDER_KINDS = ['checkin', 'lastCall', 'weighIn', 'walk', 'water', 'bedtime'] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

export interface ReminderSetting {
  on: boolean;
  /** 24 hour times, such as "20:30". */
  times: string[];
}
export type ReminderSettings = Record<ReminderKind, ReminderSetting>;

export const DEFAULT_REMINDERS: ReminderSettings = {
  checkin: { on: true, times: ['20:30'] },
  lastCall: { on: true, times: ['16:00'] },
  weighIn: { on: true, times: ['07:30'] },
  walk: { on: false, times: ['18:00'] },
  water: { on: false, times: ['11:00', '14:00', '17:00'] },
  bedtime: { on: false, times: ['22:00'] },
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fills in anything missing or broken, so old saved settings never stop the reminders. */
export function readReminders(saved: unknown): ReminderSettings {
  const from = (saved ?? {}) as Partial<Record<ReminderKind, Partial<ReminderSetting>>>;
  const read = (kind: ReminderKind): ReminderSetting => {
    const standard = DEFAULT_REMINDERS[kind];
    const mine = from[kind];
    const times = Array.isArray(mine?.times) ? mine.times.filter((t) => TIME.test(t)) : [];
    return {
      on: typeof mine?.on === 'boolean' ? mine.on : standard.on,
      times: times.length === standard.times.length ? times : standard.times,
    };
  };
  return Object.fromEntries(REMINDER_KINDS.map((k) => [k, read(k)])) as ReminderSettings;
}

export interface Reminder {
  /** The same for a kind, day and time slot, so planning again replaces and never doubles. */
  id: number;
  kind: ReminderKind;
  at: Date;
  title: string;
  body: string;
  /** The screen a tap opens. */
  route: string;
}

const TEXT: Record<ReminderKind, Pick<Reminder, 'title' | 'body' | 'route'>> = {
  checkin: { title: 'Time to check in', body: 'It takes about a minute.', route: '/check-in' },
  lastCall: {
    title: 'Your check-in is still open',
    body: "Yesterday's check-in closes at 6 pm.",
    route: '/check-in',
  },
  weighIn: { title: 'Weekly weigh-in', body: 'Step on the scale before breakfast.', route: '/weigh-in' },
  walk: { title: 'Time for a walk', body: 'A short walk now adds to your steps.', route: '/' },
  water: { title: 'Drink some water', body: 'A glass now keeps you on track.', route: '/' },
  bedtime: { title: 'Time to wind down', body: 'Going to bed now helps your sleep goal.', route: '/' },
};

const EPOCH = '2026-01-01';
export const reminderId = (kind: ReminderKind, day: Day, slot: number): number =>
  diffDays(EPOCH, day) * 100 + REMINDER_KINDS.indexOf(kind) * 10 + slot + 1;

/**
 * Every reminder to put on the phone, from now until `days` ahead. Android's repeating alarms are
 * neither exact nor skippable, so each one is planned separately, and the plan is made again
 * whenever the app opens or a check-in is saved.
 */
export function planReminders(input: {
  now: Date;
  settings: ReminderSettings;
  /** Days that already have a check-in. */
  done: ReadonlySet<Day>;
  /** Days that already have a weigh-in. */
  weighed?: ReadonlySet<Day>;
  days?: number;
}): Reminder[] {
  const { now, settings, done, weighed, days = 30 } = input;
  const today = toDay(now);
  const plan: Reminder[] = [];
  for (let i = 0; i <= days; i++) {
    const day = addDays(today, i);
    for (const kind of REMINDER_KINDS) {
      const { on, times } = settings[kind];
      if (!on || (kind === 'weighIn' && (weekday(day) !== 6 || weighed?.has(day)))) continue;
      times.forEach((time, slot) => {
        const [h, m] = time.split(':').map(Number) as [number, number];
        const when = at(day, h, m);
        if (when <= now) return;
        // A last call only makes sense while yesterday's check-in is still open.
        if (kind === 'lastCall' && h >= OPEN_HOUR) return;
        // Whichever check-in is open when it rings must still be unanswered.
        if ((kind === 'checkin' || kind === 'lastCall') && done.has(openDay(when))) return;
        plan.push({ id: reminderId(kind, day, slot), kind, at: when, ...TEXT[kind] });
      });
    }
  }
  return plan.toSorted((a, b) => a.at.getTime() - b.at.getTime());
}
