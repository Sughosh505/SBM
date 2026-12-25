import { afterEach, describe, expect, it, vi } from 'vitest';
import { addDays, at, dayStatus, diffDays, openDay, toDay, weekOf, weekStart, weekday } from './day';
import { formatMinutes, formatTime, greeting, longDate, relativeDay, weekLabel, weekRange } from './format';

afterEach(() => vi.unstubAllEnvs());

describe('days', () => {
  it('adds and counts across months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(diffDays('2026-12-25', '2027-01-04')).toBe(10);
    expect(diffDays('2027-01-04', '2026-12-25')).toBe(-10);
  });

  it('runs weeks from Monday to Sunday', () => {
    expect(weekday('2026-12-21')).toBe(0);
    expect(weekday('2026-12-27')).toBe(6);
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekOf('2026-12-30')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
  });

  it.each(['Asia/Kolkata', 'America/New_York', 'Pacific/Auckland', 'UTC'])(
    'uses the phone clock in %s, through clock changes',
    (zone) => {
      vi.stubEnv('TZ', zone);
      expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(
        { 'Asia/Kolkata': -330, 'America/New_York': 300, 'Pacific/Auckland': -780, UTC: 0 }[zone],
      );
      // Every day of 2026 follows the one before it, whatever the clocks do.
      for (let day = '2026-01-01'; day < '2027-01-01'; day = addDays(day, 1)) {
        expect(toDay(at(day, 0))).toBe(day);
        expect(toDay(at(day, 23, 59))).toBe(day);
        expect(openDay(at(day, 17, 59))).toBe(addDays(day, -1));
        expect(openDay(at(day, 18, 0))).toBe(day);
      }
    },
  );
});

describe('the check-in window', () => {
  const firstDay = '2026-12-22';
  const status = (day: string, now: Date, done = false) => dayStatus(day, { now, firstDay, done });

  it('has exactly one day open, changing at 6 pm', () => {
    const before = at('2026-12-26', 17, 59);
    expect(status('2026-12-25', before)).toBe('open');
    expect(status('2026-12-26', before)).toBe('upcoming');
    const after = at('2026-12-26', 18);
    expect(status('2026-12-25', after)).toBe('missed');
    expect(status('2026-12-26', after)).toBe('open');
    expect(status('2026-12-27', after)).toBe('upcoming');
  });

  it('never calls a day before joining missed', () => {
    const now = at('2026-12-26', 20);
    expect(status('2026-12-21', now)).toBe('before');
    expect(status('2026-12-22', now)).toBe('missed');
    expect(status('2026-12-21', now, true)).toBe('done');
  });

  it('lets someone who joins in the morning do yesterday straight away', () => {
    const now = at('2026-12-22', 9);
    expect(status('2026-12-21', now)).toBe('open');
    expect(status('2026-12-21', at('2026-12-22', 18))).toBe('before');
  });
});

describe('words', () => {
  const now = at('2026-12-26', 9);
  it('names days the way people do', () => {
    expect(relativeDay('2026-12-26', now)).toBe('today');
    expect(relativeDay('2026-12-25', now)).toBe('yesterday');
    expect(relativeDay('2026-12-23', now)).toBe('on Wednesday');
    expect(longDate('2026-12-25')).toBe('Friday 25 December');
    expect(weekRange('2026-12-28')).toBe('28 Dec to 3 Jan');
    expect(weekLabel('2026-12-21', now)).toBe('This week');
    expect(weekLabel('2026-12-14', now)).toBe('Last week');
    expect(weekLabel('2026-11-02', now)).toBe('7 weeks ago');
  });

  it('writes durations and times plainly', () => {
    expect(formatMinutes(480)).toBe('8h');
    expect(formatMinutes(430)).toBe('7h 10m');
    expect(formatMinutes(45)).toBe('45m');
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(424.6)).toBe('7h 5m');
    expect(formatTime('20:30')).toBe('8:30\u00a0pm');
    expect(formatTime('00:05')).toBe('12:05\u00a0am');
    expect(formatTime('12:00')).toBe('12\u00a0pm');
    expect(formatTime('07:30')).toBe('7:30\u00a0am');
  });

  it('greets by the clock', () => {
    expect(greeting(at('2026-12-26', 4))).toBe('Good morning');
    expect(greeting(at('2026-12-26', 12))).toBe('Good afternoon');
    expect(greeting(at('2026-12-26', 17))).toBe('Good evening');
    expect(greeting(at('2026-12-26', 2))).toBe('Good evening');
  });
});
