import { LocalNotifications } from '@capacitor/local-notifications';
import { changedAlarms, type Alarm, type Reminder } from '@/domain/reminders';
import { native } from './phone';

export type Allowed = 'yes' | 'no' | 'ask';

const CHANNEL = 'reminders';
const answer = (state: string): Allowed => (state === 'granted' ? 'yes' : state === 'denied' ? 'no' : 'ask');

/** Whether Android lets SBM show reminders. */
export const mayRemind = async (): Promise<Allowed> => answer((await LocalNotifications.checkPermissions()).display);
/** Android's own question. After two refusals Android no longer shows it and answers "no" at once. */
export async function askToRemind(): Promise<Allowed> {
  const allowed = answer((await LocalNotifications.requestPermissions()).display);
  // What was planned while it was not allowed goes in now, except what is over.
  if (allowed === 'yes') void setReminders(last.filter((r) => r.at.getTime() > Date.now()));
  return allowed;
}

async function exact(): Promise<boolean> {
  // Asked first, because scheduling without it would open Android's settings on its own.
  return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
}

const toPhone = (r: Reminder, isExactNotification: boolean) => ({
  id: r.id,
  title: r.title,
  body: r.body,
  channelId: CHANNEL,
  isExactNotification,
  schedule: { at: r.at, allowWhileIdle: true },
  // The time is here too, because Android hands its own copy back in words that cannot be read again.
  extra: { route: r.route, at: r.at.getTime() },
});

async function set(plan: Reminder[]) {
  const { notifications } = await LocalNotifications.getPending();
  const waiting: Alarm[] = notifications.map((n) => ({ id: n.id, at: Number(n.extra?.at), title: n.title, body: n.body }));
  const { cancel, add } = changedAlarms(waiting, plan);
  if (cancel.length) await LocalNotifications.cancel({ notifications: cancel.map((id) => ({ id })) });
  if (!add.length || (await mayRemind()) !== 'yes') return;
  await LocalNotifications.createChannel({ id: CHANNEL, name: 'Reminders', importance: 4, visibility: 1, vibration: true });
  const onTime = await exact();
  await LocalNotifications.schedule({ notifications: add.map((r) => toPhone(r, onTime)) });
}

let turn: Promise<void> = Promise.resolve();
let last: Reminder[] = [];

/** Makes the phone's alarms match this plan. One at a time, so two quick changes never mix. */
export function setReminders(plan: Reminder[]): Promise<void> {
  if (!native) return Promise.resolve();
  last = plan;
  turn = turn.then(() => set(plan)).catch((error: unknown) => console.warn('Reminders were not set', error));
  return turn;
}

/** Takes away reminders that already rang. Whoever has SBM open does not need them. */
export const clearShown = () => void (native && LocalNotifications.removeAllDeliveredNotifications().catch(() => {}));

/** One reminder in a few seconds, to see that they come. */
export async function tryReminder(r: Reminder): Promise<void> {
  await LocalNotifications.createChannel({ id: CHANNEL, name: 'Reminders', importance: 4, visibility: 1, vibration: true });
  await LocalNotifications.schedule({ notifications: [toPhone(r, await exact())] });
}

/** Calls back with the screen a tapped reminder leads to, also when the tap started the app. */
export function onReminderTap(open: (route: string) => void) {
  if (!native) return;
  void LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const route: unknown = notification.extra?.route;
    if (typeof route === 'string' && route.startsWith('/')) open(route);
  });
}
