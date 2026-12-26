import { addDays, diffDays, toDay, weekStart, type Day } from './day';
import type { Exercise, ExerciseType, Hunger, Intensity } from './types';

const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const dateOf = (day: Day) => new Date(`${day}T12:00:00Z`);
const fmt = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
  return (day: Day) => f.format(dateOf(day));
};

export const formatNumber = (n: number): string => numbers.format(n);
export const formatKg = (kg: number): string => kg.toFixed(1);

/** 430 becomes "7h 10m", 480 becomes "8h". */
export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const dayMonth = fmt({ day: 'numeric', month: 'long' });
/** "3 December 2026" */
export const fullDate = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
/** "21 Dec" */
export const shortDate = fmt({ day: 'numeric', month: 'short' });
/** "Fri 25 Dec" */
export const dayDate = (day: Day): string => `${weekdayShort(day)} ${shortDate(day)}`;
const weekdayShort = fmt({ weekday: 'short' });
/** "Friday" */
export const weekdayName = fmt({ weekday: 'long' });
/** "Friday 25 December" */
export const longDate = (day: Day): string => `${weekdayName(day)} ${dayMonth(day)}`;

export const weekRange = (monday: Day): string =>
  `${shortDate(monday)} to ${shortDate(addDays(monday, 6))}`;

/** "This week", "Last week", "3 weeks ago" */
export function weekLabel(monday: Day, now: Date): string {
  const weeks = Math.round(diffDays(monday, weekStart(toDay(now))) / 7);
  if (weeks <= 0) return 'This week';
  return weeks === 1 ? 'Last week' : `${weeks} weeks ago`;
}

/** "today", "yesterday", or "on Friday" */
export function relativeDay(day: Day, now: Date): string {
  const ago = diffDays(day, toDay(now));
  if (ago === 0) return 'today';
  return ago === 1 ? 'yesterday' : `on ${weekdayName(day)}`;
}

/** "today", "yesterday" or "5 days ago" */
export function daysAgo(day: Day, now: Date): string {
  const ago = diffDays(day, toDay(now));
  if (ago <= 0) return 'today';
  return ago === 1 ? 'yesterday' : `${ago} days ago`;
}

/** "8:30 pm" from "20:30". Never breaks between the two. */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''}\u00a0${h < 12 ? 'am' : 'pm'}`;
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h >= 4 && h < 12) return 'Good morning';
  return h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening';
}

export const EXERCISE_LABEL: Record<Exercise, string> = {
  done: 'Yes',
  rest: 'Took a rest day',
  missed: 'No, missed it',
};
export const TYPE_LABEL: Record<ExerciseType, string> = {
  strength: 'Strength',
  cardio: 'Endurance',
  both: 'Hybrid',
};
export const INTENSITY_LABEL: Record<Intensity, string> = {
  light: 'Light',
  moderate: 'Moderate',
  hard: 'High',
};
export const HUNGER_LABEL: Record<Hunger, string> = {
  none: 'Was not hungry at all',
  short: '1-2 hours',
  medium: '3-4 hours',
  long: 'Hungry most of the time',
};
