import { expect, it } from 'vitest';
import { fullDate } from './format';

it('writes a date with its year, for the day someone joined', () => {
  expect(fullDate('2026-12-03')).toBe('3 December 2026');
});
