/** A calendar day on the person's phone, written YYYY-MM-DD so days compare as text. */
export type Day = string;

/** A day's check-in opens at this hour and closes at the same hour the next day. */
export const OPEN_HOUR = 18;

const pad = (n: number) => String(n).padStart(2, '0');
// Day sums run at noon UTC, so a clock change can never skip or repeat a day.
const noon = (day: Day) => new Date(`${day}T12:00:00Z`);

export const toDay = (d: Date): Day =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(day: Day, n: number): Day {
  const d = noon(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const diffDays = (from: Day, to: Day): number =>
  Math.round((noon(to).getTime() - noon(from).getTime()) / 86_400_000);

/** Monday is 0, Sunday is 6. */
export const weekday = (day: Day): number => (noon(day).getUTCDay() + 6) % 7;

export const weekStart = (day: Day): Day => addDays(day, -weekday(day));

export const weekOf = (day: Day): Day[] => {
  const monday = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

/** A moment on a day, in the phone's own time. */
export function at(day: Day, hour: number, minute = 0): Date {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour, minute);
}

/** The one day whose check-in is open right now. */
export function openDay(now: Date): Day {
  const today = toDay(now);
  return now.getHours() >= OPEN_HOUR ? today : addDays(today, -1);
}

export type DayStatus = 'done' | 'open' | 'missed' | 'upcoming' | 'before';

export function dayStatus(
  day: Day,
  { now, firstDay, done }: { now: Date; firstDay: Day; done: boolean },
): DayStatus {
  if (done) return 'done';
  const open = openDay(now);
  if (day === open) return 'open';
  if (day > open) return 'upcoming';
  return day < firstDay ? 'before' : 'missed';
}
