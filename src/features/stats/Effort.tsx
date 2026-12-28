import { ArrowRightIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { timeWay, useWay } from '@/app/way';
import { useMe } from '@/data/me';
import { addDays, toDay, weekOf, weekStart } from '@/domain/day';
import { shortDate, weekLabel, weekRange } from '@/domain/format';
import { weeksBack } from '@/domain/home';
import { TRENDS, type TrendId } from '@/domain/stats';
import { Arrive } from '@/ui/Arrive';
import { IconButton } from '@/ui/Button';
import { Segmented } from '@/ui/Segmented';
import { TrendCard } from './TrendCard';

type Span = 'week' | 'long';
const LONG = 8;

/** Every question of the check-in, week by week or eight weeks at a time. */
export function Effort({ now }: { now: Date }) {
  const { history } = useMe();
  const [span, setSpan] = useState<Span>('week');
  const [back, setBack] = useState(0);
  const [reading, setReading] = useState<{ id: TrendId; at: number } | null>(null);
  const onAt = useCallback((id: TrendId, at: number | null) => setReading(at === null ? null : { id, at }), []);

  const long = span === 'long';
  const step = long ? LONG : 1;
  // Eight weeks go by eight at a time, and hold the week that was open.
  const page = Math.floor(back / step);
  const last = Math.floor(weeksBack(history, now) / step);
  const monday = addDays(weekStart(toDay(now)), -7 * page * step);
  const first = long ? addDays(monday, -7 * (LONG - 1)) : monday;
  const way = useWay(first, timeWay);
  const go = (to: number) => {
    setBack(to * step);
    setReading(null);
  };
  const something = useMemo(() => {
    const known = (from: string) => weekOf(from).some((d) => history.byDay.has(d) || history.health.has(d));
    return Array.from({ length: step }, (_, i) => addDays(first, i * 7)).some(known);
  }, [history, first, step]);

  if (!history.checkIns.length && !history.health.size) return <NewHere />;
  return (
    <>
      <Segmented
        legend="How much to show"
        className="mt-3"
        options={[
          { value: 'week', label: 'Week' },
          { value: 'long', label: '8 weeks' },
        ]}
        value={span}
        onChange={(to) => {
          setSpan(to);
          setReading(null);
        }}
      />
      <div className="sticky top-0 z-5 -mx-5 flex items-center justify-between bg-page px-2 pt-(--edge-top) pb-1.5">
        <IconButton label={long ? 'Earlier weeks' : 'Earlier week'} disabled={page >= last} onClick={() => go(page + 1)}>
          <CaretLeftIcon weight="bold" />
        </IconButton>
        <div className="text-center" aria-live="polite">
          <Arrive key={first} way={way} from={20}>
            <p id="shown" className="text-xl leading-tight font-semibold tracking-tight">
              {long ? (page === 0 ? 'Last 8 weeks' : `${page * LONG} weeks earlier`) : weekLabel(monday, now)}
            </p>
            <p className="text-sm text-quiet">{long ? `${shortDate(first)} to ${shortDate(addDays(monday, 6))}` : weekRange(monday)}</p>
          </Arrive>
        </div>
        <IconButton label={long ? 'Later weeks' : 'Later week'} disabled={page <= 0} onClick={() => go(page - 1)}>
          <CaretRightIcon weight="bold" />
        </IconButton>
      </div>
      {something ? (
        <>
          <Legend />
          <div className="mt-3 flex flex-col gap-2.5">
            {TRENDS.map((id) => (
              <TrendCard key={id} id={id} monday={monday} long={long} now={now} at={reading?.id === id ? reading.at : null} onAt={onAt} />
            ))}
          </div>
        </>
      ) : (
        <div className="mt-2 rounded-tile glass p-5">
          <p className="text-lg font-semibold tracking-tight">Nothing logged{long ? ' in these weeks' : page ? ' that week' : ' yet this week'}</p>
          <p className="mt-1 text-soft">{page || long ? 'Your other weeks are a tap away.' : 'Your next check-in starts the charts. Earlier weeks are a tap away.'}</p>
        </div>
      )}
    </>
  );
}

const Legend = () => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-quiet">
    <Sign name="Reached">
      <rect x="3" y="1" width="10" height="14" rx="2" className="fill-soft" />
    </Sign>
    <Sign name="Not reached">
      <rect x="3" y="7" width="10" height="8" rx="2" className="fill-soft" opacity="0.5" />
    </Sign>
    <Sign name="Target">
      <line x1="0" x2="16" y1="8" y2="8" className="stroke-soft" strokeWidth="1.5" strokeDasharray="4 2" />
    </Sign>
    <Sign name="Unknown">
      <line x1="2" x2="14" y1="14" y2="14" className="stroke-edge" strokeWidth="2" strokeLinecap="round" />
    </Sign>
  </div>
);
const Sign = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <span className="flex items-center gap-1.5">
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      {children}
    </svg>
    {name}
  </span>
);

/** Before the first check-in there is nothing to draw, and twelve empty charts would not help. */
const NewHere = () => (
  <div className="mt-4 rounded-tile glass p-5">
    <p className="text-xl leading-tight font-semibold tracking-tight">Your charts start with your first check-in</p>
    <p className="mt-2 text-soft">Each question gets a chart of its own, with your target as a dashed line. After a few days you can see how the week is going.</p>
    <Link to="/" className="press mt-2 flex min-h-12 items-center gap-2 font-medium underline decoration-edge underline-offset-4">
      Go to Home
      <ArrowRightIcon weight="bold" aria-hidden />
    </Link>
  </div>
);
