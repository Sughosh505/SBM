import { ArrowRightIcon, CaretRightIcon, CheckIcon, CloudSlashIcon, ScalesIcon } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { grow, GROWS } from '@/app/grow';
import { useNow } from '@/app/now';
import { useSteps, useWatch } from '@/app/PhoneLink';
import { useMe, useWaiting } from '@/data/me';
import { toDay, type Day } from '@/domain/day';
import { dayDate, daysAgo, formatKg, greeting } from '@/domain/format';
import { totalStars } from '@/domain/history';
import { checkInCard } from '@/domain/home';
import { latestWeight, weighInDue } from '@/domain/weight';
import { hasDraft } from '@/features/checkin/draft';
import { Button } from '@/ui/Button';
import { Pull } from '@/ui/Pull';
import { DayPanel } from './DayPanel';
import { StarCounter, type Landing } from './StarCounter';
import { Rise, Tiles } from './Tiles';
import { useFirstLook, useOpening, Waking } from './waking';
import { Week } from './Week';

export function Home() {
  return <Today key={useOpening()} />;
}

function Today() {
  const { profile, history, weights, refresh } = useMe();
  const watch = useWatch();
  useSteps();
  const now = useNow();
  const navigate = useNavigate();
  const location = useLocation();
  // Stars that were just earned. Read once, then dropped, so a reload does not fly them again.
  const [landing] = useState<Landing[]>(() => location.state?.stars ?? []);
  const [landingDay, setLandingDay] = useState<Day | null>(() => location.state?.day ?? null);
  const first = useFirstLook() && !landing.length;
  useEffect(() => {
    if (location.state) navigate('.', { replace: true, preventScrollReset: true });
  }, [location.state, navigate]);

  // Once they have landed, swiping through the weeks must not light them up again.
  useEffect(() => {
    const timer = setTimeout(() => setLandingDay(null), 3_000);
    return () => clearTimeout(timer);
  }, []);

  const [opened, setOpened] = useState<Day | null>(null);
  const [stale, setStale] = useState(false);
  const stars = useMemo(() => totalStars(history), [history]);
  const due = weighInDue(weights, toDay(now));
  const checkIn = (from: 'steps' | 'tile') => navigate('/check-in', grow('in', from));

  return (
    <Waking value={first}>
      <Pull onPull={async () => {
          const [fresh] = await Promise.all([refresh(), watch.read()]);
          setStale(!fresh);
        }}>
        <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
          <header className="pt-1">
            <div className="flex items-center gap-2.5">
              <p className="flex-1 text-quiet">{dayDate(toDay(now))}</p>
              <StarCounter total={stars} landing={landing} />
              <Link to="/profile" aria-label="Your profile" className="press -mr-1 grid size-12 shrink-0 place-content-center">
                <span aria-hidden className="grid size-11 place-content-center rounded-full glass text-lg font-semibold">
                  {[...profile.name][0]?.toUpperCase()}
                </span>
              </Link>
            </div>
            <h1 className="mt-0.5 text-2xl leading-tight font-semibold tracking-tight">
              <span className="whitespace-nowrap">{greeting(now)},</span> <span className="inline-block max-w-full">{profile.name}</span>
            </h1>
          </header>

          <Offline stale={stale} />

          <div className="mt-4 flex flex-col gap-2.5">
            {due && <WeightTile now={now} due />}
            <Tiles now={now} />
            <Rise order={4}>
              <CheckIn now={now} onStart={checkIn} />
            </Rise>
          </div>

          <Rise order={5}>
            <Week now={now} opened={opened} onOpen={setOpened} landing={landingDay} />
            {!due && (
              <div className="mt-2.5">
                <WeightTile now={now} />
              </div>
            )}
          </Rise>
        </main>
      </Pull>
      <DayPanel day={opened} now={now} onClose={() => setOpened(null)} onCheckIn={() => navigate('/check-in')} />
    </Waking>
  );
}

/** Steps are sent all the time while someone walks. Only a change that stays behind is worth a word. */
function useStuck(): boolean {
  const waiting = useWaiting() > 0;
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setStuck(waiting), waiting ? 2_500 : 0);
    return () => clearTimeout(timer);
  }, [waiting]);
  return waiting && stuck;
}

/** On its own, so that sending a change draws only this line again and not all of Home. */
function Offline({ stale }: { stale: boolean }) {
  const stuck = useStuck();
  if (!stuck && !stale) return null;
  return (
    <output className="mt-4 flex items-center gap-2 text-sm text-soft">
      <CloudSlashIcon className="shrink-0 text-xl" aria-hidden />
      {stuck ? 'Your last change is safe on this phone. It is sent as soon as there is internet.' : 'No connection. This is what the phone remembers.'}
    </output>
  );
}

/** The one thing to do today, and until when. */
function CheckIn({ now, onStart }: { now: Date; onStart: (from: 'steps' | 'tile') => void }) {
  const { profile, history } = useMe();
  const { day, state, note } = checkInCard(history, now);
  const begun = useMemo(() => state === 'open' && hasDraft(profile.id, day), [profile.id, day, state]);
  return (
    <div className="mt-1.5 text-center">
      {state === 'done' ? (
        <Button look="quiet" style={GROWS} onClick={() => onStart('tile')} icon={<CheckIcon weight="bold" className="text-steps" aria-hidden />}>
          Check-in complete
        </Button>
      ) : (
        <Button style={GROWS} disabled={state === 'first'} onClick={() => onStart('steps')} icon={<ArrowRightIcon weight="bold" aria-hidden />}>
          {begun ? 'Continue check-in' : 'Start check-in'}
        </Button>
      )}
      <p className="mt-2 text-sm text-quiet">{state === 'done' ? `Tap to see it. ${note}` : note}</p>
    </div>
  );
}

/** Sits at the top when a week has gone by since the last weigh-in, and at the bottom otherwise. */
function WeightTile({ now, due = false }: { now: Date; due?: boolean }) {
  const { weights } = useMe();
  const last = latestWeight(weights);
  return (
    <Link to="/weigh-in" className="press flex min-h-18 items-center gap-4 rounded-tile glass py-3 pr-4 pl-5">
      <ScalesIcon weight={due ? 'fill' : 'regular'} className="shrink-0 text-2xl text-soft" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-tight font-semibold tracking-tight">{due ? 'Time to weigh in' : 'Update weight'}</span>
        <span className="block text-sm text-quiet">{last ? `${formatKg(last.kg)} kg, ${daysAgo(last.day, now)}` : 'No weight yet'}</span>
      </span>
      <CaretRightIcon weight="bold" className="shrink-0 text-quiet" aria-hidden />
    </Link>
  );
}
