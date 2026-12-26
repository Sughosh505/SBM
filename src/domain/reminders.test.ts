import { describe, expect, it } from 'vitest';
import { addDays, at } from './day';
import { changedAlarms, DEFAULT_REMINDERS as D, planReminders, readReminders, reminderWhen, timeProblem, type ReminderSettings } from './reminders';

const only = (kind: keyof ReminderSettings, times?: string[]): ReminderSettings => ({
  ...(Object.fromEntries(Object.entries(D).map(([k, v]) => [k, { ...v, on: false }])) as ReminderSettings),
  [kind]: { on: true, times: times ?? D[kind].times },
});
const plan = (settings: ReminderSettings, now: Date, done: string[] = [], days = 7) =>
  planReminders({ now, settings, done: new Set(done), days }).map((r) => r.at.toLocaleString('sv').slice(0, 16));

const noon = at('2026-12-26', 12); // Saturday

describe('planning', () => {
  it('puts a check-in reminder on every evening ahead', () => {
    expect(plan(only('checkin'), noon, [], 2)).toEqual(['2026-12-26 20:30', '2026-12-27 20:30', '2026-12-28 20:30']);
  });
  it('drops the reminder for a day that is already done', () => {
    expect(plan(only('checkin'), at('2026-12-26', 19), ['2026-12-26'], 1)).toEqual(['2026-12-27 20:30']);
  });
  it('sends the last call only while yesterday is unanswered', () => {
    expect(plan(only('lastCall'), noon, [], 1)).toEqual(['2026-12-26 16:00', '2026-12-27 16:00']);
    expect(plan(only('lastCall'), noon, ['2026-12-25'], 1)).toEqual(['2026-12-27 16:00']);
    expect(plan(only('lastCall', ['19:00']), noon)).toEqual([]);
  });
  it('weighs in on Sundays only', () => {
    expect(plan(only('weighIn'), noon, [], 14)).toEqual(['2026-12-27 07:30', '2027-01-03 07:30']);
  });
  it('leaves out a weigh-in that is already done', () => {
    const planned = planReminders({ now: noon, settings: only('weighIn'), done: new Set(), weighed: new Set(['2026-12-27']), days: 14 });
    expect(planned.map((r) => r.at)).toEqual([at('2027-01-03', 7, 30)]);
  });
  it('never plans the past', () => {
    expect(plan(only('water'), at('2026-12-26', 14), [], 0)).toEqual(['2026-12-26 17:00']);
  });
  it('gives every reminder its own number, the same each time', () => {
    const all = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, { ...v, on: true }])) as ReminderSettings;
    const make = (now: Date) => planReminders({ now, settings: all, done: new Set() });
    const ids = make(noon).map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(200);
    expect(ids.length).toBeLessThan(400); // Android allows an app 500 alarms.
    expect(Math.max(...ids)).toBeLessThan(2 ** 31);
    const later = new Set(make(at('2026-12-27', 12)).map((r) => r.id));
    expect(ids.filter((id) => later.has(id)).length).toBeGreaterThan(190);
  });
  it('covers a month, so a phone left alone keeps reminding', () => {
    expect(planReminders({ now: noon, settings: D, done: new Set() }).at(-1)!.at.getTime())
      .toBeGreaterThan(at(addDays('2026-12-26', 29), 0).getTime());
  });
});

describe('saved settings', () => {
  it('fall back to the defaults when missing or broken', () => {
    expect(readReminders(null)).toEqual(D);
    expect(readReminders({ checkin: { on: 'yes', times: ['25:00'] }, walk: { on: true } })).toEqual({ ...D, walk: { ...D.walk, on: true } });
    expect(readReminders({ checkin: { on: false, times: ['21:15'] } }).checkin).toEqual({ on: false, times: ['21:15'] });
  });
});

describe('alarms on the phone', () => {
  const planned = planReminders({ now: noon, settings: D, done: new Set(), days: 3 });
  const onPhone = planned.map((r) => ({ id: r.id, title: r.title, body: r.body, at: r.at.getTime() }));
  it('are left alone when nothing changed', () => {
    expect(changedAlarms(onPhone, planned)).toEqual({ cancel: [], add: [] });
  });
  it('are all new on a new phone, and all go when signing out', () => {
    expect(changedAlarms([], planned)).toEqual({ cancel: [], add: planned });
    expect(changedAlarms(onPhone, [])).toEqual({ cancel: planned.map((r) => r.id), add: [] });
  });
  it('are set again when their time or their words changed', () => {
    const [first, second, ...rest] = onPhone;
    const { cancel, add } = changedAlarms([{ ...first!, at: first!.at + 60_000 }, { ...second!, body: 'Old words' }, ...rest], planned);
    expect(cancel).toEqual([first!.id, second!.id]);
    expect(add).toEqual(planned.slice(0, 2));
  });
  it('without a readable time are set again', () => {
    expect(changedAlarms([{ ...onPhone[0]!, at: Number.NaN }], planned.slice(0, 1)).add).toEqual(planned.slice(0, 1));
  });
  it('go when they are no longer wanted', () => {
    expect(changedAlarms([...onPhone, { ...onPhone[0]!, id: 7 }], planned)).toEqual({ cancel: [7], add: [] });
  });
});

describe('in words', () => {
  const words = (text: string) => text.replaceAll('\u00a0', ' ');
  it('says when a reminder rings', () => {
    expect(words(reminderWhen('checkin', ['20:30']))).toBe('Every day at 8:30 pm');
    expect(words(reminderWhen('weighIn', ['07:30']))).toBe('Sundays at 7:30 am');
    expect(words(reminderWhen('water', ['11:00', '14:00', '17:00']))).toBe('Every day at 11 am, 2 pm and 5 pm');
  });
  it('says what is wrong with a time', () => {
    expect(timeProblem('checkin', ['20:30'])).toBeNull();
    expect(timeProblem('checkin', [''])).toBe('Pick a time.');
    expect(timeProblem('water', ['11:00', '', '17:00'])).toBe('Pick every time.');
    expect(timeProblem('water', ['11:00', '11:00', '17:00'])).toBe('Pick a different time for each.');
    expect(timeProblem('lastCall', ['17:59'])).toBeNull();
    expect(timeProblem('lastCall', ['18:00'])).toContain('before 6');
  });
});
