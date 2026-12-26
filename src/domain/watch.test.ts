import { describe, expect, it } from 'vitest';
import { addDays, at } from './day';
import { healthDays, newDays, WATCH_DAYS, type WatchReading } from './watch';

const TODAY = '2026-12-26';
const sleep = (from: Date, to: Date) => ({ start: from.getTime(), end: to.getTime() });
const read = (r: Partial<WatchReading>) => healthDays({ steps: [], sleep: [], ...r }, TODAY);
const night = (...sleeps: ReturnType<typeof sleep>[]) => read({ sleep: sleeps }).map((d) => [d.day, d.sleepMinutes]);

describe('steps', () => {
  it('are taken day by day', () => {
    expect(read({ steps: [{ day: '2026-12-25', steps: 8432 }, { day: TODAY, steps: 120 }] })).toEqual([
      { day: '2026-12-25', steps: 8432, sleepMinutes: null },
      { day: TODAY, steps: 120, sleepMinutes: null },
    ]);
  });
  it('that were not recorded are not zero', () => {
    expect(read({})).toEqual([]);
  });
  it('stay within what the database takes', () => {
    expect(read({ steps: [{ day: TODAY, steps: 900_000 }] })[0]!.steps).toBe(200_000);
  });
  it('outside the last 30 days are left out', () => {
    const first = addDays(TODAY, 1 - WATCH_DAYS);
    const days = [addDays(first, -1), first, TODAY, addDays(TODAY, 1)].map((day) => ({ day, steps: 5 }));
    expect(read({ steps: days }).map((d) => d.day)).toEqual([first, TODAY]);
  });
});

describe('sleep', () => {
  it('belongs to the day it ends on', () => {
    expect(night(sleep(at('2026-12-25', 23), at(TODAY, 6, 30)))).toEqual([[TODAY, 450]]);
  });
  it('that ends after 6 pm is the start of the next night', () => {
    expect(night(sleep(at('2026-12-25', 21), at('2026-12-25', 23)), sleep(at('2026-12-25', 23, 45), at(TODAY, 6)))).toEqual([[TODAY, 495]]);
    expect(night(sleep(at('2026-12-25', 17), at('2026-12-25', 17, 59)))).toEqual([['2026-12-25', 59]]);
    expect(night(sleep(at('2026-12-25', 17), at('2026-12-25', 18)))).toEqual([[TODAY, 60]]);
  });
  it('adds a nap to the night before it', () => {
    expect(night(sleep(at('2026-12-25', 23), at(TODAY, 6)), sleep(at(TODAY, 14), at(TODAY, 14, 40)))).toEqual([[TODAY, 460]]);
  });
  it('seen by phone and watch counts once', () => {
    const watch = sleep(at('2026-12-25', 23), at(TODAY, 6));
    expect(night(watch, watch)).toEqual([[TODAY, 420]]);
    expect(night(watch, sleep(at('2026-12-25', 22, 30), at(TODAY, 5)))).toEqual([[TODAY, 450]]);
    // One inside the other, and one after both.
    expect(night(watch, sleep(at(TODAY, 1), at(TODAY, 2)), sleep(at(TODAY, 7), at(TODAY, 7, 30)))).toEqual([[TODAY, 450]]);
  });
  it('that nobody ended is not a night', () => {
    expect(night(sleep(at('2026-12-23', 23), at(TODAY, 7)))).toEqual([]);
    expect(night(sleep(at(TODAY, 7), at(TODAY, 7)))).toEqual([]);
  });
  it('never makes a day longer than a day', () => {
    expect(night(sleep(at('2026-12-24', 19), at('2026-12-25', 18, 30)), sleep(at('2026-12-25', 18, 30), at(TODAY, 17)))).toEqual([[TODAY, 1440]]);
  });
});

describe('what is new', () => {
  const known = [{ day: TODAY, steps: 100, sleepMinutes: 420 }];
  it('is only what differs', () => {
    expect(newDays(known, [{ day: TODAY, steps: 100, sleepMinutes: 420 }])).toEqual([]);
    expect(newDays(known, [{ day: TODAY, steps: 100, sleepMinutes: null }])).toEqual([]);
    const more = { day: TODAY, steps: 140, sleepMinutes: 420 };
    expect(newDays(known, [more])).toEqual([more]);
    const longer = { day: TODAY, steps: null, sleepMinutes: 435 };
    expect(newDays(known, [longer])).toEqual([longer]);
  });
  it('is every day that was not known', () => {
    const other = { day: '2026-12-25', steps: 0, sleepMinutes: null };
    expect(newDays(known, [other])).toEqual([other]);
  });
});
