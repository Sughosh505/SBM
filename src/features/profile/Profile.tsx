import { BellIcon, QuestionIcon, TargetIcon, WatchIcon } from '@phosphor-icons/react';
import { useState, useSyncExternalStore } from 'react';
import { useMe } from '@/data/me';
import { formatKg, formatNumber, fullDate } from '@/domain/format';
import { lastFound, onFound } from '@/native/update';
import { Button } from '@/ui/Button';
import { AboutSheet, type Detail } from './AboutSheet';
import { List, Row, Waiting } from './parts';
import { SignOutSheet } from './SignOutSheet';

const PAGES = [
  { to: '/profile/goals', label: 'Goals', note: 'Sleep, steps, exercise and food', Icon: TargetIcon },
  { to: '/profile/reminders', label: 'Reminders', note: 'When SBM reminds you', Icon: BellIcon },
  { to: '/profile/watch', label: 'Watch', note: 'Steps, sleep and workouts', Icon: WatchIcon },
  { to: '/profile/help', label: 'Help', note: 'How SBM works', Icon: QuestionIcon },
] as const;

const UPDATE = {
  nothing: null,
  pages: 'A newer version is ready. It opens the next time you start SBM.',
  app: 'There is a newer SBM that has to be installed. This one keeps working, but gets nothing new.',
} as const;

/** Who is using SBM, what can be changed about them, and the way to everything else. */
export function Profile() {
  const { profile } = useMe();
  const update = UPDATE[useSyncExternalStore(onFound, lastFound)];
  // A new number with every opening, so a sheet starts from what is saved now.
  const [sheet, setSheet] = useState<{ what: Detail | 'out'; n: number; open: boolean }>({ what: 'name', n: 0, open: false });
  const show = (what: Detail | 'out') => setSheet((s) => ({ what, n: s.n + 1, open: true }));
  const close = () => setSheet((s) => ({ ...s, open: false }));

  return (
    <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
      <h1 className="pt-4 text-2xl leading-tight font-semibold tracking-tight">Profile</h1>
      <div className="mt-5 flex items-center gap-4">
        <span aria-hidden className="grid size-16 shrink-0 place-content-center rounded-full glass text-2xl font-semibold">
          {[...profile.name][0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xl leading-tight font-semibold tracking-tight wrap-break-word">{profile.name}</p>
          <p className="text-sm text-quiet">Since {fullDate(profile.firstDay)}</p>
        </div>
      </div>
      <Waiting />

      <h2 className="mt-7 font-semibold">You</h2>
      <List>
        <Row label="Name" value={profile.name} onClick={() => show('name')} />
        <Row label="Height" value={profile.heightCm === null ? 'Not set' : `${formatNumber(profile.heightCm)}\u00a0cm`} onClick={() => show('height')} />
        <Row label="Goal weight" value={profile.goalWeightKg === null ? 'Not set' : `${formatKg(profile.goalWeightKg)}\u00a0kg`} onClick={() => show('goal')} />
      </List>

      <List className="mt-2.5">
        {PAGES.map(({ to, label, note, Icon }) => (
          <Row key={to} to={to} label={label} note={note} mark={<Icon className="mr-1 shrink-0 text-2xl text-soft" aria-hidden />} />
        ))}
      </List>

      <Button look="bare" className="mt-5" onClick={() => show('out')}>
        Sign out
      </Button>
      <p className="mt-1 text-center text-sm text-quiet">SBM version {import.meta.env.VITE_VERSION}</p>
      <output className="mt-1 block text-center text-sm text-soft">{update}</output>

      {sheet.what === 'out' ? (
        <SignOutSheet key={sheet.n} open={sheet.open} onClose={close} />
      ) : (
        <AboutSheet key={sheet.n} what={sheet.what} open={sheet.open} onClose={close} />
      )}
    </main>
  );
}
