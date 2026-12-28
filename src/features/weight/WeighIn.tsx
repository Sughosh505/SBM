import { XIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useBack } from '@/app/back';
import { useNow } from '@/app/now';
import { usePageWay } from '@/app/way';
import { useMe } from '@/data/me';
import { useSaver } from '@/data/saver';
import { toDay } from '@/domain/day';
import { daysAgo, formatKg } from '@/domain/format';
import { latestWeight, nextMilestone, round1, startingWeight, WEIGHT_RANGE } from '@/domain/weight';
import { Arrive } from '@/ui/Arrive';
import { BigNumber } from '@/ui/BigNumber';
import { IconButton } from '@/ui/Button';
import { QuestionTitle } from '@/ui/Flow';
import { SaveButton } from '@/ui/SaveButton';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import { Road } from './Road';

/** One number, once a week. A second one on the same day replaces the first. */
export function WeighIn() {
  const { profile, weights } = useMe();
  const now = useNow();
  const navigate = useNavigate();
  const today = toDay(now);
  // What there was before this weigh-in, so the comparison stays put while it is saved.
  const [before] = useState(weights);
  const last = latestWeight(before);
  const [kg, setKg] = useState(last?.kg ?? profile.startWeightKg ?? 70);
  const leave = () => navigate('/');
  useBack(leave);
  const { state, run } = useSaver(leave);

  const { goalWeightKg: goal } = profile;
  const start = startingWeight(profile.startWeightKg, before) ?? kg;
  const next = nextMilestone(start, kg, goal);

  return (
    <Arrive way={usePageWay()}>
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-(--edge-top) pb-(--edge-bottom)">
        <header className="-mx-2 flex h-14 items-center justify-end">
          <IconButton label="Close" onClick={leave}>
            <XIcon weight="bold" />
          </IconButton>
        </header>
        <QuestionTitle>What do you weigh today?</QuestionTitle>
        <div className="flex flex-1 flex-col justify-end gap-7 py-6">
          {goal !== null && goal !== start && <Road start={start} current={kg} goal={goal} />}
          <div>
            <BigNumber text={formatKg(kg)} unit="kg" edit={{ value: kg, min: WEIGHT_RANGE.min, max: WEIGHT_RANGE.max, decimals: 1, label: 'Weight in kg', onChange: setKg }} />
            <p className="mt-2 min-h-[2lh] text-soft">
              {last ? `${change(kg - last.kg)} ${daysAgo(last.day, now)}. ` : 'This is your first weigh-in. '}
              {next && `${formatKg(Math.abs(round1(kg - next.to)))}\u00a0kg to ${next.isGoal ? 'your goal' : 'the next stop'}, ${formatKg(next.to)}\u00a0kg.`}
              {goal !== null && goal !== start && !next && 'That is your goal weight.'}
            </p>
          </div>
          <Stepper name="Weight" value={kg} valueText={`${formatKg(kg)} kg`} min={WEIGHT_RANGE.min} max={WEIGHT_RANGE.max} tape={TAPES.kg} tone="steps" onChange={setKg} />
        </div>
        <footer className="flex flex-col gap-2 pt-2">
          <SaveButton state={state} onClick={() => void run({ kind: 'weight', weight: { day: today, kg } })} />
        </footer>
      </main>
    </Arrive>
  );
}

/** Says what changed, and never whether that is good. */
function change(by: number): string {
  const d = round1(by);
  if (d === 0) return 'The same as';
  return `${formatKg(Math.abs(d))}\u00a0kg ${d < 0 ? 'less' : 'more'} than`;
}
