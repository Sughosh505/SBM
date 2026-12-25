import { Navigate, Outlet, ScrollRestoration } from 'react-router';
import { MeProvider, useMe } from '@/data/me';
import { signOut, usePerson } from '@/data/session';
import { Button } from '@/ui/Button';
import { FourBars } from '@/ui/FourBars';
import { Mark } from '@/ui/Mark';

/** Signed-in screens. Their data is loaded here, so no screen has to handle "not there yet". */
export function SignedIn() {
  const person = usePerson();
  if (!person) return <Navigate to="/sign-in" replace />;
  return (
    <MeProvider key={person.id} person={person} loading={<Loading />} failed={failed} stranger={<Stranger />}>
      <Outlet />
      <ScrollRestoration />
    </MeProvider>
  );
}

/** Everything after the first setup. */
export function Ready() {
  return useMe().profile.ready ? <Outlet /> : <Navigate to="/welcome" replace />;
}

/** Lies where Home will be, so nothing jumps when the numbers arrive. */
function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading" className="relative mx-auto flex max-w-md flex-col gap-2.5 px-5 pt-(--edge-top)">
      <div className="shimmer mt-4 mb-2.5 h-11 w-52 rounded-full bg-tile" />
      <div className="shimmer h-31 rounded-tile bg-tile" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="shimmer h-44 rounded-tile bg-tile" />
        <div className="shimmer h-44 rounded-tile bg-tile" />
      </div>
      <div className="shimmer h-25 rounded-tile bg-tile" />
      <div className="shimmer mt-1.5 h-14.5 rounded-full bg-tile" />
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

const Stranger = () => (
  <Message title="This account is not part of SBM" body="Set up an account with the family code, or sign in with the email you used for that.">
    <Button onClick={() => void signOut()}>Sign in with another account</Button>
  </Message>
);
