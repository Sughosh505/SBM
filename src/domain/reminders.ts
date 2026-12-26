import { addDays, at, diffDays, OPEN_HOUR, openDay, toDay, weekday, type Day } from './day';
import { formatTime } from './format';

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

const LISTS = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** "Every day at 8:30 pm", "Sundays at 7:30 am" */
export const reminderWhen = (kind: ReminderKind, times: readonly string[]): string =>
  `${kind === 'weighIn' ? 'Sundays' : 'Every day'} at ${LISTS.format(times.map(formatTime))}`;

/** What is wrong with these times, or null. */
export function timeProblem(kind: ReminderKind, times: readonly string[]): string | null {
  if (!times.every((t) => TIME.test(t))) return times.length > 1 ? 'Pick every time.' : 'Pick a time.';
  if (new Set(times).size < times.length) return 'Pick a different time for each.';
  if (kind === 'lastCall' && Number(times[0]!.slice(0, 2)) >= OPEN_HOUR) return "Pick a time before 6\u00a0pm, when yesterday's check-in closes.";
  return null;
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

export const REMINDER_TEXT: Record<ReminderKind, Pick<Reminder, 'title' | 'body' | 'route'>> = {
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
        plan.push({ id: reminderId(kind, day, slot), kind, at: when, ...REMINDER_TEXT[kind] });
      });
    }
  }
  return plan.toSorted((a, b) => a.at.getTime() - b.at.getTime());
}

/** A reminder as it already waits on the phone. */
export interface Alarm extends Pick<Reminder, 'id' | 'title' | 'body'> {
  /** In milliseconds. */
  at: number;
}

/** What has to change on the phone to get from the alarms it has to the ones it should have. */
export function changedAlarms(waiting: readonly Alarm[], plan: readonly Reminder[]): { cancel: number[]; add: Reminder[] } {
  const wanted = new Map(plan.map((r) => [r.id, r]));
  const same = (a: Alarm, r?: Reminder) => r !== undefined && a.at === r.at.getTime() && a.title === r.title && a.body === r.body;
  const kept = new Set(waiting.filter((a) => same(a, wanted.get(a.id))).map((a) => a.id));
  return { cancel: waiting.map((a) => a.id).filter((id) => !kept.has(id)), add: plan.filter((r) => !kept.has(r.id)) };
}
