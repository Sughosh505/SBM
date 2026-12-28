import { CaretLeftIcon, CaretRightIcon, CloudSlashIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useBack } from '@/app/back';
import { usePageWay } from '@/app/way';
import { useWaiting } from '@/data/me';
import { Arrive } from '@/ui/Arrive';
import { Button, IconButton } from '@/ui/Button';

/** A page under Profile, without the tab bar: a way back at the top, also for Android's gesture. */
export function SubPage({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const back = () => navigate('/profile');
  useBack(back);
  return (
    <Arrive way={usePageWay()}>
      <main className="mx-auto max-w-md px-5 pt-(--edge-top) pb-(--edge-bottom)">
        <header className="-mx-2 flex h-14 items-center">
          <IconButton label="Back" onClick={back}>
            <CaretLeftIcon weight="bold" />
          </IconButton>
        </header>
        <h1 className="text-2xl leading-tight font-semibold tracking-tight">{title}</h1>
        {children}
      </main>
    </Arrive>
  );
}

export const List = ({ children, className = 'mt-3' }: { children: ReactNode; className?: string }) => (
  <ul className={`${className} overflow-hidden rounded-tile glass`}>{children}</ul>
);

interface RowProps {
  /** Left of the words: an icon, or a pillar's mark. */
  mark?: ReactNode;
  label: string;
  value?: string;
  note?: string;
  /** A row either leads somewhere or does something. */
  to?: string;
  onClick?: () => void;
}

const ROW = 'press flex min-h-15 w-full items-center gap-3 px-5 py-3 text-left focus-visible:-outline-offset-3';

export function Row({ mark, label, value, note, to, onClick }: RowProps) {
  const inside = (
    <>
      {mark}
      {note ? (
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-tight font-semibold tracking-tight">{label}</span>
          <span className="block text-sm text-quiet">{note}</span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-soft">{label}</span>
          <span className="max-w-full font-semibold wrap-break-word">{value}</span>
        </span>
      )}
      <CaretRightIcon weight="bold" className="shrink-0 text-quiet" aria-hidden />
    </>
  );
  return (
    <li className="border-line not-first:border-t">
      {to ? (
        <Link to={to} className={ROW}>
          {inside}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={ROW}>
          {inside}
        </button>
      )}
    </li>
  );
}

/** Said only while a change is still on this phone. */
export function Waiting() {
  const waiting = useWaiting();
  if (!waiting) return null;
  return (
    <output className="mt-4 flex items-center gap-2 text-sm text-soft">
      <CloudSlashIcon className="shrink-0 text-xl" aria-hidden />
      Your last change is safe on this phone. It is sent as soon as there is internet.
    </output>
  );
}

/** Something the phone still has to allow, and the button for it. */
export function Ask({ title, children, action, onClick }: { title: string; children: ReactNode; action?: string; onClick?: () => void }) {
  return (
    <section className="mt-5 rounded-tile glass p-5">
      <h2 className="text-lg leading-tight font-semibold tracking-tight">{title}</h2>
      <p className="mt-1.5 text-soft">{children}</p>
      {action && (
        <Button className="mt-4" onClick={onClick}>
          {action}
        </Button>
      )}
    </section>
  );
}
