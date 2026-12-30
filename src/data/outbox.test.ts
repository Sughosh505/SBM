import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_REMINDERS } from '@/domain/reminders';
import { emptyMeal } from '@/domain/meals';
import { perfect } from '@/domain/testing';
import { DEFAULT_TARGETS, type MealId, type Workout } from '@/domain/types';
import { apply, combine, keyOf, type Change } from './changes';
import { createOutbox, type SendResult } from './outbox';
import { fromCheckIn, fromHealth, fromMeal, fromProfile, fromTargets, toCheckIn, toHealth, toMeal, toTargets, type Snapshot } from './rows';

const shelf = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    size: () => m.size,
  };
};
const checkin = (day: string, steps = 1): Change => ({ kind: 'checkin', checkIn: perfect(day, { steps }) });
const weight = (day: string, kg: number): Change => ({ kind: 'weight', weight: { day, kg } });

describe('sending', () => {
  it('sends straight away and keeps nothing behind', async () => {
    const s = shelf();
    const send = vi.fn(async (): Promise<SendResult> => 'sent');
    const box = createOutbox(s, 'x', send);
    box.add(checkin('2026-12-25'));
    expect(await box.flush()).toBe('sent');
    expect([send.mock.calls.length, box.waiting(), s.size()]).toEqual([1, 0, 0]);
  });

  it('keeps a check-in made offline, also after the app was closed, and sends it later', async () => {
    const s = shelf();
    const before = createOutbox(s, 'x', async () => 'offline');
    before.add(checkin('2026-12-25', 7));
    expect(await before.flush()).toBe('offline');
    expect(before.waiting()).toBe(1);

    const sent: Change[] = [];
    const after = createOutbox(s, 'x', async (c) => (sent.push(c), 'sent'));
    expect(after.waiting()).toBe(1);
    expect(await after.flush()).toBe('sent');
    expect(sent).toEqual([checkin('2026-12-25', 7)]);
    expect(createOutbox(s, 'x', async () => 'sent').waiting()).toBe(0);
  });

  it('sends only the last version of the same day', async () => {
    const sent: Change[] = [];
    const box = createOutbox(shelf(), 'x', async (c) => (sent.push(c), 'sent'));
    box.add(checkin('2026-12-25', 1));
    box.add(checkin('2026-12-25', 2));
    box.add(weight('2026-12-25', 70));
    await box.flush();
    expect(sent).toEqual([checkin('2026-12-25', 2), weight('2026-12-25', 70)]);
  });

  it('does not lose an edit made while the first version is on its way', async () => {
    const sent: number[] = [];
    let release = () => {};
    const box = createOutbox(shelf(), 'x', async (c) => {
      sent.push((c as { checkIn: { steps: number } }).checkIn.steps);
      if (sent.length === 1) await new Promise<void>((r) => (release = r));
      return 'sent';
    });
    box.add(checkin('2026-12-25', 1));
    const first = box.flush();
    box.add(checkin('2026-12-25', 2));
    const second = box.flush();
    release();
    expect(await Promise.all([first, second])).toEqual(['sent', 'sent']);
    expect(sent).toEqual([1, 2]);
    expect(box.waiting()).toBe(0);
  });

  it('drops a refused change, still sends the rest, and reports it', async () => {
    const sent: string[] = [];
    const box = createOutbox(shelf(), 'x', async (c) => {
      if (c.kind === 'weight') throw new Error('23514');
      sent.push(c.kind);
      return 'sent';
    });
    box.add(weight('2026-12-25', 5));
    box.add(checkin('2026-12-25'));
    await expect(box.flush()).rejects.toThrow('23514');
    expect(sent).toEqual(['checkin']);
    expect(box.waiting()).toBe(0);
    expect(await box.flush()).toBe('sent');
  });

  it('starts empty when the saved copy is damaged', () => {
    const s = shelf();
    s.setItem('x', '{oops');
    expect(createOutbox(s, 'x', async () => 'sent').waiting()).toBe(0);
  });
});

describe('changes', () => {
  const snapshot: Snapshot = {
    profile: { id: 'a', name: 'Asha', heightCm: null, startWeightKg: null, goalWeightKg: null, firstDay: '2026-12-01', reminders: DEFAULT_REMINDERS, ready: false },
    targets: DEFAULT_TARGETS,
    checkIns: [perfect('2026-12-24')],
    health: [{ day: '2026-12-24', steps: 5_000, sleepMinutes: 400 }],
    weights: [{ day: '2026-12-20', kg: 70 }],
    meals: [],
  };
  it('show at once, in day order', () => {
    const s = [checkin('2026-12-23', 5), checkin('2026-12-24', 6), weight('2026-12-20', 69.5)].reduce(apply, snapshot);
    expect(s.checkIns.map((c) => [c.day, c.steps])).toEqual([['2026-12-23', 5], ['2026-12-24', 6]]);
    expect(s.weights).toEqual([{ day: '2026-12-20', kg: 69.5 }]);
  });
  it('do not wipe sleep when the watch sends only steps', () => {
    const health: Change = { kind: 'health', days: [{ day: '2026-12-24', steps: 6_000, sleepMinutes: null }] };
    expect(apply(snapshot, health).health).toEqual([{ day: '2026-12-24', steps: 6_000, sleepMinutes: 400 }]);
  });
  it('keep the workouts of a day until the watch says something else about them', () => {
    const health = (workouts?: Workout[]): Change => ({ kind: 'health', days: [{ day: '2026-12-24', steps: 6_000, sleepMinutes: null, workouts }] });
    const run = [{ kind: 56, minutes: 32 }];
    const after = (...changes: Change[]) => changes.reduce(apply, snapshot).health[0]!.workouts;
    expect(after(health(run), health())).toEqual(run);
    expect(after(health(run), health([]))).toEqual([]);
    expect(combine(health(run), health())).toEqual(health(run));
  });
  it('replace a meal, and leave the other meals and days alone', () => {
    const meal = (day: string, id: MealId, protein: number): Change => ({ kind: 'meal', meal: { ...emptyMeal(day, id), protein } });
    const changes = [meal('2026-12-24', 'lunch', 1), meal('2026-12-24', 'dinner', 2), meal('2026-12-23', 'lunch', 3), meal('2026-12-24', 'lunch', 4)];
    expect(changes.reduce(apply, snapshot).meals.map((m) => [m.day, m.meal, m.protein])).toEqual([
      ['2026-12-24', 'dinner', 2], ['2026-12-23', 'lunch', 3], ['2026-12-24', 'lunch', 4],
    ]);
    // Without internet each of them waits on its own.
    expect(new Set(changes.map(keyOf)).size).toBe(3);
  });
  it('join profile edits instead of replacing them', () => {
    const joined = combine({ kind: 'profile', patch: { heightCm: 170 } }, { kind: 'profile', patch: { ready: true } });
    expect(joined).toEqual({ kind: 'profile', patch: { heightCm: 170, ready: true } });
  });
});

describe('rows', () => {
  it('survive the trip to the database and back', () => {
    const c = perfect('2026-12-24', { exercise: 'rest', exerciseType: null, intensity: null, water: 2.25, fromMeals: ['protein', 'water'] });
    expect(toCheckIn(fromCheckIn(c))).toEqual(c);
    const trained = { day: '2026-12-24', steps: null, sleepMinutes: null, workouts: [{ kind: 56, minutes: 32 }] };
    expect(toHealth(fromHealth(trained))).toEqual(trained);
    const snack = { ...emptyMeal('2026-12-24', 'extra-1', 'Tea'), milk: 0.5 };
    expect(toMeal(fromMeal(snack))).toEqual(snack);
    expect(toTargets(fromTargets(DEFAULT_TARGETS))).toEqual(DEFAULT_TARGETS);
  });
  it('send only the parts of the profile that changed', () => {
    expect(fromProfile({ goalWeightKg: null }, new Date())).toEqual({ goal_weight_kg: null });
    expect(fromProfile({ ready: true }, new Date(0))).toEqual({ onboarded_at: '1970-01-01T00:00:00.000Z' });
  });
});
