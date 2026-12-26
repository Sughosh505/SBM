import { BellIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { REMINDER_KINDS, REMINDER_TEXT, reminderId, reminderWhen, type ReminderKind, type ReminderSettings } from '@/domain/reminders';
import { askToRemind, mayRemind, tryReminder, type Allowed } from '@/native/alarms';
import { native, Phone, type PhoneInfo } from '@/native/phone';
import { Button } from '@/ui/Button';
import { Switch } from '@/ui/Switch';
import { Ask, SubPage, Waiting } from './parts';
import { REMINDER_NAME, ReminderSheet } from './ReminderSheet';

/** The six reminders: on or off, and when. */
export function Reminders() {
  const { profile, save } = useMe();
  const phone = usePhone();
  const [failed, setFailed] = useState(false);
  const [sheet, setSheet] = useState<{ kind: ReminderKind; n: number; open: boolean }>({ kind: 'checkin', n: 0, open: false });

  const change = (reminders: ReminderSettings) => {
    setFailed(false);
    save({ kind: 'profile', patch: { reminders } }).catch(() => setFailed(true));
  };

  return (
    <SubPage title="Reminders">
      <p className="mt-1.5 text-soft">
        {native ? 'They ring on this phone, also without internet.' : 'They ring only in the Android app. What you choose here counts there too.'}
      </p>
      <Waiting />
      <InTheWay {...phone} />
      {failed && (
        <p role="alert" className="mt-4 text-fault">
          That could not be saved. Try again in a minute.
        </p>
      )}
      <ul className="mt-5 overflow-hidden rounded-tile bg-tile">
        {REMINDER_KINDS.map((kind) => {
          const setting = profile.reminders[kind];
          return (
            <Item
              key={kind}
              name={REMINDER_NAME[kind]}
              on={setting.on}
              when={reminderWhen(kind, setting.times)}
              onOpen={() => setSheet((s) => ({ kind, n: s.n + 1, open: true }))}
              onSwitch={(on) => change({ ...profile.reminders, [kind]: { ...setting, on } })}
            />
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-quiet">
        A check-in reminder stays away once that check-in is done. Last call comes only while the one for yesterday is still open.
      </p>
      <Try {...phone} />
      <ReminderSheet key={sheet.n} kind={sheet.kind} open={sheet.open} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </SubPage>
  );
}

interface ItemProps {
  name: string;
  when: string;
  on: boolean;
  onOpen: () => void;
  onSwitch: (on: boolean) => void;
}

function Item({ name, when, on, onOpen, onSwitch }: ItemProps) {
  // The bell swings when it is switched on, not when the page opens.
  const [swings, setSwings] = useState(false);
  return (
    <li className="flex items-center border-line pr-3 not-first:border-t">
      <button type="button" onClick={onOpen} className="press flex min-h-18 min-w-0 flex-1 items-center gap-4 py-3 pl-5 text-left focus-visible:-outline-offset-3">
        <motion.span
          aria-hidden
          style={{ originY: 0.1 }}
          animate={{ rotate: on && swings ? [0, 18, -15, 10, -6, 0] : 0 }}
          transition={{ duration: 0.75 }}
          className={clsx('shrink-0 text-2xl', on ? 'text-text' : 'text-edge')}
        >
          <BellIcon weight={on ? 'fill' : 'regular'} />
        </motion.span>
        <span className="min-w-0">
          <span className="block text-lg leading-tight font-semibold tracking-tight">{name}</span>
          <span className="block text-sm text-quiet">{on ? when : 'Off'}</span>
        </span>
      </button>
      <Switch
        on={on}
        label={name}
        onChange={(next) => {
          setSwings(true);
          onSwitch(next);
        }}
      />
    </li>
  );
}

/** Phones that stop apps in the background of their own accord, and where that is switched off. */
const MAKER: Record<string, string> = {
  samsung: 'On a Samsung phone, also search the settings for "Never sleeping apps" and add SBM there.',
  oneplus: 'On a OnePlus phone, also open "Battery usage" on the app page and allow background activity.',
};

/** What this phone allows, looked up again on coming back from Android's settings. */
function usePhone() {
  const [allowed, setAllowed] = useState<Allowed | null>(null);
  const [phone, setPhone] = useState<PhoneInfo | null>(null);
  const look = useCallback(async () => {
    setAllowed(await mayRemind());
    setPhone(await Phone.info());
  }, []);
  useEffect(() => {
    if (!native) return;
    const again = () => {
      if (document.visibilityState === 'visible') look().catch(() => {});
    };
    again();
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [look]);
  return { allowed, setAllowed, phone, setPhone };
}
type OnPhone = ReturnType<typeof usePhone>;

/** What stands in the way of reminders, one thing at a time. */
function InTheWay({ allowed, setAllowed, phone, setPhone }: OnPhone) {
  if (!allowed || !phone) return null;
  if (allowed === 'no') {
    return (
      <Ask title="Reminders are blocked" action="Open settings" onClick={() => void Phone.openSettings({ page: 'notifications' }).catch(() => {})}>
        Android does not let SBM show anything. Switch notifications on for SBM.
      </Ask>
    );
  }
  if (allowed === 'ask') {
    return (
      <Ask title="Reminders are blocked" action="Allow reminders" onClick={() => void askToRemind().then(setAllowed, () => {})}>
        Android has to allow SBM to show them.
      </Ask>
    );
  }
  if (phone.batteryFree) return null;
  return (
    <Ask title="They may come late" action="Let SBM run" onClick={() => void Phone.freeBattery().then(setPhone, () => {})}>
      This phone may put SBM to sleep to save battery, and hold its reminders back.
    </Ask>
  );
}

/** A way to see one, and what else to check on phones that are strict about the battery. */
function Try({ allowed, phone }: OnPhone) {
  const [sent, setSent] = useState(false);
  if (allowed !== 'yes' || !phone) return null;
  const test = async () => {
    const id = reminderId('checkin', toDay(new Date()), 8);
    await tryReminder({ id, kind: 'checkin', at: new Date(Date.now() + 5_000), ...REMINDER_TEXT.checkin });
    setSent(true);
  };
  const maker = MAKER[phone.maker];
  return (
    <section className="mt-7">
      <h2 className="font-semibold">If a reminder does not come</h2>
      {maker && (
        <>
          <p className="mt-1.5 text-soft">{maker}</p>
          <button type="button" onClick={() => void Phone.openSettings({ page: 'app' }).catch(() => {})} className="press min-h-12 font-medium text-soft underline decoration-edge underline-offset-4">
            Open the app page
          </button>
        </>
      )}
      <Button look="quiet" className="mt-3" onClick={() => void test().catch(() => {})}>
        Try a reminder
      </Button>
      <output className="mt-2 block min-h-[1lh] text-center text-sm text-quiet">{sent && 'One comes in 5 seconds.'}</output>
    </section>
  );
}
