import type { Day } from '@/domain/day';
import { someWeeks } from '@/domain/examples';
import { DEFAULT_REMINDERS } from '@/domain/reminders';
import { DEFAULT_TARGETS } from '@/domain/types';
import { apply, type Change } from './changes';
import type { SendResult } from './outbox';
import type { Snapshot } from './rows';

const KEY = 'sbm.tryout';

/** Takes the place of the database in a copy that has none, so it can still be tried. */
export const phone = {
  load: async (): Promise<Snapshot | null> => JSON.parse(localStorage.getItem(KEY) ?? 'null'),
  send: async (_id: string, change: Change): Promise<SendResult> => {
    const known = await phone.load();
    if (known) localStorage.setItem(KEY, JSON.stringify(apply(known, change)));
    return 'sent';
  },
};

/** Starts over: as someone new, or with some weeks of examples. */
export function fillPhone(id: string, name: string, today: Day, examples: boolean) {
  const { checkIns, health, weights, firstDay } = someWeeks(today);
  const profile = { id, name, reminders: DEFAULT_REMINDERS };
  const snapshot: Snapshot = examples
    ? {
        profile: { ...profile, heightCm: 165, startWeightKg: 70, goalWeightKg: 63, firstDay, ready: true },
        targets: DEFAULT_TARGETS,
        checkIns,
        // Today so far, as a watch would have sent it.
        health: [...health, { day: today, steps: 9_480, sleepMinutes: 430 }],
        weights,
      }
    : {
        profile: { ...profile, heightCm: null, startWeightKg: null, goalWeightKg: null, firstDay: today, ready: false },
        targets: DEFAULT_TARGETS,
        checkIns: [],
        health: [],
        weights: [],
      };
  localStorage.setItem(KEY, JSON.stringify(snapshot));
}
