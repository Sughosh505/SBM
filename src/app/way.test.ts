import { expect, it } from 'vitest';
import { pageWay } from './way';

it('slides between tabs in the order of the bar', () => {
  expect(pageWay('/', '/meals')).toBe(1);
  expect(pageWay('/food', '/meals')).toBe(-1);
  expect(pageWay('/profile', '/stats')).toBe(-1);
  expect(pageWay('/stats', '/')).toBe(-1);
});

it('brings a page opened from a tab in from the right, and the tab back from the left', () => {
  for (const page of ['/profile/goals', '/profile/reminders', '/profile/watch', '/profile/help']) {
    expect([pageWay('/profile', page), pageWay(page, '/profile')]).toEqual([1, -1]);
  }
  expect([pageWay('/', '/weigh-in'), pageWay('/weigh-in', '/')]).toEqual([1, -1]);
});

it('leaves the check-in to its button, and everything else where it is', () => {
  for (const other of ['/check-in', '/welcome', '/sign-in']) {
    expect([pageWay('/', other), pageWay(other, '/')]).toEqual([0, 0]);
  }
  expect(pageWay('/stats', '/stats')).toBe(0);
  expect(pageWay('/profile/watch', '/profile/help')).toBe(0);
});
