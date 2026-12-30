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

describe('workouts', () => {
  const RUN = 56;
  const WALK = 79;
  const WEIGHTS = 81;
  const OTHER = 0;
  const session = (kind: number, from: Date, to: Date) => ({ kind, start: from.getTime(), end: to.getTime() });
  const trained = (...workouts: ReturnType<typeof session>[]) =>
    read({ workouts }).filter((d) => d.workouts!.length).map((d) => [d.day, d.workouts!.map((w) => [w.kind, w.minutes])]);

  it('belong to the day they were started on, in order', () => {
    expect(trained(session(WEIGHTS, at(TODAY, 18), at(TODAY, 18, 45)), session(RUN, at(TODAY, 7), at(TODAY, 7, 32)), session(RUN, at('2026-12-25', 23, 40), at(TODAY, 0, 20)))).toEqual([
      ['2026-12-25', [[RUN, 40]]],
      [TODAY, [[RUN, 32], [WEIGHTS, 45]]],
    ]);
  });
  it('are never a walk', () => {
    expect(trained(session(WALK, at(TODAY, 7), at(TODAY, 8)))).toEqual([]);
    // A walk that the phone saw at the same time does not hide the run.
    expect(trained(session(WALK, at(TODAY, 7), at(TODAY, 9)), session(RUN, at(TODAY, 7, 10), at(TODAY, 7, 40)))).toEqual([[TODAY, [[RUN, 30]]]]);
  });
  it('recorded by two apps count once', () => {
    const run = session(RUN, at(TODAY, 7), at(TODAY, 7, 30));
    expect(trained(run, run)).toEqual([[TODAY, [[RUN, 30]]]]);
    expect(trained(run, session(RUN, at(TODAY, 7, 5), at(TODAY, 7, 45)))).toEqual([[TODAY, [[RUN, 40]]]]);
    // The one that says what it was wins, also when it is shorter.
    expect(trained(session(OTHER, at(TODAY, 6, 55), at(TODAY, 7, 40)), run)).toEqual([[TODAY, [[RUN, 30]]]]);
    // One that starts as the other ends is another one.
    expect(trained(run, session(WEIGHTS, at(TODAY, 7, 30), at(TODAY, 8)))).toEqual([[TODAY, [[RUN, 30], [WEIGHTS, 30]]]]);
  });
  it('that were started by mistake or never ended are left out', () => {
    expect(trained(session(RUN, at(TODAY, 7), new Date(at(TODAY, 7).getTime() + 59_000)), session(RUN, at('2026-12-24', 7), at(TODAY, 8)))).toEqual([]);
  });
  it('stay within what the database takes', () => {
    const many = Array.from({ length: 25 }, (_, i) => session(RUN, at(TODAY, 6, i * 2), at(TODAY, 6, i * 2 + 1)));
    expect(read({ workouts: many })[WATCH_DAYS - 1]!.workouts).toHaveLength(20);
  });
  it('are not known when SBM may not read them, which is not the same as none', () => {
    const steps = [{ day: TODAY, steps: 5 }];
    expect(read({ steps })[0]!.workouts).toBeUndefined();
    expect(read({ steps, workouts: [] }).at(-1)!.workouts).toEqual([]);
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
  it('is a workout that came, changed or was deleted, and not a day without one', () => {
    const day = { day: TODAY, steps: 100, sleepMinutes: 420 };
    const run = { ...day, workouts: [{ kind: 56, minutes: 32 }] };
    const none = { ...day, workouts: [] };
    const longer = { ...day, workouts: [{ kind: 56, minutes: 33 }] };
    const other = { ...day, workouts: [{ kind: 8, minutes: 32 }] };
    expect(newDays([day], [none])).toEqual([]);
    expect(newDays([], [{ day: TODAY, steps: null, sleepMinutes: null, workouts: [] }])).toEqual([]);
    expect(newDays([day], [run])).toEqual([run]);
    expect(newDays([run], [structuredClone(run)])).toEqual([]);
    for (const next of [longer, other, none]) expect(newDays([run], [next])).toEqual([next]);
    expect(newDays([run], [day])).toEqual([]);
  });
  it('is every day that was not known', () => {
    const other = { day: '2026-12-25', steps: 0, sleepMinutes: null };
    expect(newDays(known, [other])).toEqual([other]);
  });
});
