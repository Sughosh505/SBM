import { describe, expect, it } from 'vitest';
import { checkInCard, lastSeven, newestCheckIn, newestMeasure, weeksBack } from './home';
import { buildHistory } from './history';
import { perfect } from './testing';
import { DEFAULT_TARGETS, type CheckIn, type HealthDay } from './types';

const history = (checkIns: CheckIn[], health: HealthDay[] = [], firstDay = '2026-12-01') =>
  buildHistory({ checkIns, health, firstDay, targets: DEFAULT_TARGETS });
const evening = new Date(2026, 11, 25, 20);
const morning = new Date(2026, 11, 25, 9);

describe('tiles', () => {
  it('show today as soon as the watch knows it, before any check-in', () => {
    const h = history([perfect('2026-12-24', { steps: 12_300 })], [{ day: '2026-12-25', steps: 640, sleepMinutes: null }]);
    expect(newestMeasure(h, 'steps', morning)).toEqual({ day: '2026-12-25', value: 640, when: null });
    expect(newestMeasure(h, 'sleep', morning)).toEqual({ day: '2026-12-24', value: 480, when: 'yesterday' });
  });
  it('count zero steps as known', () => {
    const h = history([], [{ day: '2026-12-25', steps: 0, sleepMinutes: null }]);
    expect(newestMeasure(h, 'steps', morning)?.value).toBe(0);
  });
  it('show the newest check-in and say which day it is', () => {
    const h = history([perfect('2026-12-22'), perfect('2026-12-19')]);
    expect(newestCheckIn(h, evening)).toMatchObject({ day: '2026-12-22', when: 'on Tuesday' });
  });
  it('are empty when the last week is', () => {
    expect(newestCheckIn(history([perfect('2026-12-18')]), evening)).toBeNull();
    expect(newestCheckIn(history([perfect('2026-12-19')]), evening)?.day).toBe('2026-12-19');
  });
  it('chart the seven days that end today', () => {
    expect(lastSeven(evening, (d) => d.slice(8))).toEqual(['19', '20', '21', '22', '23', '24', '25']);
  });
});

describe('the check-in card', () => {
  const card = (h: ReturnType<typeof history>, now: Date) => {
    const { day, state, note } = checkInCard(h, now);
    return [day.slice(8), state, note];
  };
  it('is about today from 6 pm, and about yesterday before that', () => {
    expect(card(history([]), evening)).toEqual(['25', 'open', 'For today. Open until 6\u00a0pm tomorrow']);
    expect(card(history([]), morning)).toEqual(['24', 'open', 'For yesterday. Open until 6\u00a0pm']);
  });
  it('says when the next one opens once this one is done', () => {
    expect(card(history([perfect('2026-12-25')]), evening)).toEqual(['25', 'done', 'The next one opens at 6\u00a0pm tomorrow']);
    expect(card(history([perfect('2026-12-24')]), morning)).toEqual(['24', 'done', 'The next one opens at 6\u00a0pm']);
  });
  it('waits for the first evening of someone who just joined', () => {
    expect(card(history([], [], '2026-12-25'), morning)).toEqual(['24', 'first', 'Your first check-in opens at 6\u00a0pm']);
    expect(card(history([], [], '2026-12-25'), evening)[1]).toBe('open');
  });
});

it('goes back to the week someone joined, and no further', () => {
  expect(weeksBack(history([], [], '2026-12-25'), evening)).toBe(0);
  expect(weeksBack(history([], [], '2026-12-20'), evening)).toBe(1);
  expect(weeksBack(history([], [], '2026-12-01'), evening)).toBe(3);
});
