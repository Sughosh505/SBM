import { StarIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { memo, useId, useMemo } from 'react';
import { useMe } from '@/data/me';
import { addDays, dayStatus, toDay, weekday, type Day } from '@/domain/day';
import { longDate, shortDate, TYPE_LABEL } from '@/domain/format';
import { exerciseKinds, longTrend, weekStars, weekTrend, type Point, type TrendId } from '@/domain/stats';
import { answerFigure, averageText, changeText, dayNote, STARRED, targetText, TREND_NAME, weekNote } from '@/domain/trendText';
import { Roll } from '@/ui/Roll';
import { Scrub } from '@/ui/Scrub';
import { TONE, type Tone } from '@/ui/tone';
import { ColumnChart } from './ColumnChart';
import { LineChart } from './LineChart';

const toneOf = (id: TrendId): Tone => {
  if (id === 'score') return 'steps';
  return id === 'sleep' || id === 'steps' || id === 'exercise' ? id : 'food';
};
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

interface Props {
  id: TrendId;
  /** The Monday of the week shown, or of the last of the eight. */
  monday: Day;
  long: boolean;
  now: Date;
  /** The place that is being read, or null for the average. */
  at: number | null;
  onAt: (id: TrendId, at: number | null) => void;
}

/** One question over time: its average, the line with the goal behind it, and how often it was reached. */
export const TrendCard = memo(function TrendCard({ id, monday, long, now, at, onAt }: Props) {
  const { history } = useMe();
  const heading = useId();
  const today = toDay(now);
  const trend = useMemo(() => (long ? longTrend : weekTrend)(history, id, monday, today), [history, id, monday, long, today]);
  const { points, summary, known, targets } = trend;
  const tone = toneOf(id);
  const name = TREND_NAME[id];

  const figure = (p: Point) => {
    if (p.value === null) return { text: '–', unit: '' };
    return long ? averageText(id, p.value) : answerFigure(id, p.value, history.byDay.get(p.day));
  };
  const note = (p: Point) => {
    if (long) return weekNote(p);
    const done = history.byDay.has(p.day);
    return dayNote(id, p, dayStatus(p.day, { now, firstDay: history.firstDay, done }), history.byDay.get(p.day), history.results.get(p.day)?.starCount);
  };
  const said = (p: Point) => (p.value === null ? '' : `${Object.values(figure(p)).filter(Boolean).join(' ')}, `);

  const read = at === null ? null : points[at]!;
  const shown = read ? figure(read) : summary === null ? null : averageText(id, summary);
  const days = id === 'exercise' && !long;
  const about = read
    ? note(read)
    : summary === null
      ? 'Nothing logged'
      : days
        ? `Out of ${known} logged, goal ${targets.exerciseDays} a week`
        : `Average of ${many(known, long ? 'week' : 'day')}`;
  const change = changeText(trend, long);
  const kinds = days ? exerciseKinds(history, monday) : [];
  const Chart = (
    <Scrub
      label={`${name}, ${long ? 'week by week' : 'day by day'}`}
      valueText={shown ? `${[shown.text === '–' ? '' : shown.text, shown.unit].filter(Boolean).join(' ')} ${about}`.trim() : about}
      places={points.map((_, i) => (i + 0.5) / points.length)}
      at={at}
      onAt={(to) => onAt(id, to)}
      className="mt-2"
    >
      {id === 'exercise' ? (
        <ColumnChart key={String(long)} trend={trend} long={long} height={HIGH[id] ?? LOW} at={at} today={today} checkIn={(d) => history.byDay.get(d)} />
      ) : (
        <LineChart key={String(long)} trend={trend} long={long} tone={tone} height={HIGH[id] ?? LOW} at={at} today={today} />
      )}
      <div className="flex pt-1.5 pb-2 text-sm">
        {points.map((p, i) => (
          <span key={p.day} className={clsx('flex w-0 flex-1 whitespace-nowrap', long && i === points.length - 1 ? 'justify-end pr-3' : 'justify-center', i === at ? 'font-semibold text-text' : 'text-quiet')}>
            {long ? i % 2 === 1 && shortDate(p.day) : 'MTWTFSS'[weekday(p.day)]}
          </span>
        ))}
      </div>
    </Scrub>
  );

  return (
    <section id={id} aria-labelledby={heading} className="relative scroll-mt-[calc(var(--edge-top)+5.5rem)] rounded-tile bg-tile pt-4 pb-4">
      <div className="px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id={heading} className="text-lg leading-tight font-semibold tracking-tight">
            {name}
          </h2>
          <p className="ml-auto flex items-baseline gap-1.5 text-sm text-quiet">
            {shown ? (
              <>
                {/\d/.test(shown.text) && id !== 'hunger' ? <Roll text={shown.text} still className="text-2xl font-semibold text-text" /> : <span className="text-xl leading-[1.54] font-semibold tracking-tight text-text">{shown.text}</span>}
                {shown.unit}
              </>
            ) : (
              <span className="text-xl leading-[1.54] text-quiet">–</span>
            )}
          </p>
        </div>
        <p className="text-sm text-quiet">{about}</p>
      </div>

      {Chart}

      <div className="px-5 pt-1">
        {trend.of > 0 && (
          <p className="flex items-center gap-1.5 font-medium">
            {id === 'score' && !long ? (
              <>
                <StarIcon weight="fill" className="text-lg text-food" aria-hidden />
                {many(weekStars(history, monday), 'star')} from {many(trend.of, 'check-in')}
              </>
            ) : STARRED.has(id) && !long ? (
              <>
                <StarIcon weight="fill" className={clsx('text-lg', TONE[tone].icon)} aria-hidden />
                {many(trend.hits, 'star')} from {many(trend.of, 'check-in')}
              </>
            ) : (
              `On target ${trend.hits} of ${many(trend.of, long ? 'week' : 'day')}`
            )}
          </p>
        )}
        {kinds.length > 0 && <p className="text-soft">{kinds.map((k, i) => `${i ? KIND[k.type].toLowerCase() : KIND[k.type]} ${k.days}`).join(', ')}. A taller bar was harder.</p>}
        {change && <p className="text-soft">{change}.</p>}
        <p className="mt-1 text-sm text-quiet">
          {long && id === 'exercise' ? `Goal: ${many(targets.exerciseDays, 'day')} a week.` : targetText(id, targets)}
          {trend.goalChanged && ' Your goal changed along the way, so the band does too.'}
        </p>
      </div>

      {/* The same numbers without the picture. */}
      <div className="sr-only">
        <table>
          <caption>{`${name}, ${long ? 'week by week' : 'day by day'}`}</caption>
          <tbody>
            {points.map((p) => (
              <tr key={p.day}>
                <th scope="row">{long ? `${shortDate(p.day)} to ${shortDate(addDays(p.day, 6))}` : longDate(p.day)}</th>
                <td>{said(p) + note(p).slice(note(p).indexOf(', ') + 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
});

const KIND = { ...TYPE_LABEL, both: 'Both' };
/** The five overall charts are taller than those of single questions. */
const HIGH: Partial<Record<TrendId, number>> = { score: 136, sleep: 136, steps: 136, exercise: 124, food: 136 };
const LOW = 104;
