import { ArrowRightIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useMe } from '@/data/me';
import { daysAgo, formatKg } from '@/domain/format';
import { bmi, latestWeight, nextMilestone, round1, startingWeight } from '@/domain/weight';
import { Road } from '@/features/weight/Road';
import { Badges } from './Badges';
import { Bmi } from './Bmi';
import { WeightChart } from './WeightChart';

/** The marker walks the road once each time the app is opened. */
let walked = false;

/** The slow things: weight and badges. */
export function Progress({ now }: { now: Date }) {
  const { profile, weights } = useMe();
  const last = latestWeight(weights);
  const start = startingWeight(profile.startWeightKg, weights);
  const { goalWeightKg: goal } = profile;
  const next = last && start !== null ? nextMilestone(start, last.kg, goal) : null;
  const index = last && bmi(last.kg, profile.heightCm);
  const [travel] = useState(() => !walked);
  const shown = Boolean(last && goal !== null);
  useEffect(() => {
    if (shown) walked = true;
  }, [shown]);

  return (
    <>
      <div className="mt-4 flex flex-col gap-2.5">
        {last && start !== null ? (
          <>
            <section aria-labelledby="weight" className="rounded-tile glass px-5 pt-4 pb-5">
              <h2 id="weight" className="text-lg leading-tight font-semibold tracking-tight">
                Weight
              </h2>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="flex items-baseline gap-1.5 text-quiet">
                  <span className="figure text-4xl leading-tight font-semibold text-text">{formatKg(last.kg)}</span> kg
                </p>
                <p className="text-sm text-quiet">{daysAgo(last.day, now)}</p>
              </div>
              <p className="text-soft">{sinceStart(last.kg - start, start)}</p>
              {goal !== null && goal !== start && (
                <div className="mt-4">
                  <Road start={start} current={last.kg} goal={goal} travel={travel} />
                </div>
              )}
              {next && (
                <p className="mt-3 text-soft">
                  {formatKg(Math.abs(round1(last.kg - next.to)))}&nbsp;kg to {next.isGoal ? 'your goal' : 'the next stop'}, {formatKg(next.to)}&nbsp;kg.
                </p>
              )}
              {goal !== null && !next && <p className="mt-3 text-soft">You have reached your goal weight, {formatKg(goal)}&nbsp;kg.</p>}
              {goal === null && <More to="/profile">Set a goal weight</More>}
            </section>
            {index ? <Bmi value={index} kg={last.kg} heightCm={profile.heightCm!} /> : <NoHeight />}
            <WeightChart weights={weights} stop={next?.to ?? null} />
          </>
        ) : (
          <section aria-labelledby="weight" className="rounded-tile glass p-5">
            <h2 id="weight" className="text-lg leading-tight font-semibold tracking-tight">
              No weight yet
            </h2>
            <p className="mt-1 text-soft">Weigh in once a week, and the way to your goal shows up here.</p>
            <More to="/weigh-in">Weigh in</More>
          </section>
        )}
      </div>
      <Badges now={now} />
    </>
  );
}

const NoHeight = () => (
  <section aria-labelledby="bmi" className="rounded-tile glass p-5">
    <h2 id="bmi" className="text-lg leading-tight font-semibold tracking-tight">
      BMI
    </h2>
    <p className="mt-1 text-soft">Add your height, and your place on the BMI scale shows up here.</p>
    <More to="/profile">Add your height</More>
  </section>
);

const More = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="press mt-1 flex min-h-12 items-center gap-2 font-medium underline decoration-edge underline-offset-4">
    {children}
    <ArrowRightIcon weight="bold" aria-hidden />
  </Link>
);

/** Says what changed, and never whether that is good. */
function sinceStart(by: number, start: number): string {
  const d = round1(by);
  if (d === 0) return `The same as at the start.`;
  return `${formatKg(Math.abs(d))}\u00a0kg ${d < 0 ? 'less' : 'more'} than at the start, ${formatKg(start)}\u00a0kg.`;
}
