import { useEffect } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { MeProvider, useMe } from '@/data/me';
import { signOut, usePerson } from '@/data/session';
import { setReminders } from '@/native/alarms';
import { Button } from '@/ui/Button';
import { FourBars } from '@/ui/FourBars';
import { Mark } from '@/ui/Mark';
import { PhoneLink } from './PhoneLink';
import { PageWay, pageWay, useWay } from './way';

/** Signed-in screens. Their data is loaded here, so no screen has to handle "not there yet". */
export function SignedIn() {
  const person = usePerson();
  // Whoever signed out is not reminded any more.
  useEffect(() => {
    if (!person) void setReminders([]);
  }, [person]);
  if (!person) return <Navigate to="/sign-in" replace />;
  return (
    <MeProvider key={person.id} person={person} loading={<Loading />} failed={failed}>
      <Outlet />
      <ScrollRestoration />
    </MeProvider>
  );
}

/** Everything after the first setup. */
export function Ready() {
  if (!useMe().profile.ready) return <Navigate to="/welcome" replace />;
  return (
    <PhoneLink>
      <Pages />
    </PhoneLink>
  );
}

/** Remembers the page before this one, so the next knows which side it comes from. */
function Pages() {
  const way = useWay(useLocation().pathname, pageWay);
  return (
    <PageWay value={way}>
      <Outlet />
    </PageWay>
  );
}

/** Lies where Home will be, so nothing jumps when the numbers arrive. */
function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading" className="relative mx-auto flex max-w-md flex-col gap-2.5 px-5 pt-(--edge-top)">
      <div className="shimmer mt-4 mb-2.5 h-11 w-52 rounded-full glass" />
      <div className="shimmer h-31 rounded-tile glass" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="shimmer h-44 rounded-tile glass" />
        <div className="shimmer h-44 rounded-tile glass" />
      </div>
      <div className="shimmer h-25 rounded-tile glass" />
      <div className="shimmer mt-1.5 h-14.5 rounded-full glass" />
      <FourBars className="absolute inset-0 m-auto h-16 w-fit" />
    </main>
  );
}

function Message({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-(--edge-top) pb-(--edge-bottom)">
      <Mark className="mt-10 h-12 self-start" />
      <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-soft">{body}</p>
      <div className="mt-auto flex flex-col gap-2">{children}</div>
    </main>
  );
}

const Failed = ({ retry }: { retry: () => void }) => (
  <Message title="We could not load your days" body="Check the internet connection on this phone, then try again.">
    <Button onClick={retry}>Try again</Button>
    <Button look="bare" onClick={() => void signOut()}>
      Sign out
    </Button>
  </Message>
);

const failed = (retry: () => void) => <Failed retry={retry} />;
