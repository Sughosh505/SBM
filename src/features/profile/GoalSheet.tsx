import { ArrowRightIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useMe } from '@/data/me';
import { useSaver } from '@/data/saver';
import { formatMinutes, formatNumber } from '@/domain/format';
import { fitGoal, GOAL_LIMITS, onTarget, type GoalId } from '@/domain/goals';
import { BigNumber } from '@/ui/BigNumber';
import { SaveButton } from '@/ui/SaveButton';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import type { Tape } from '@/ui/Ruler';
import type { Tone } from '@/ui/tone';

export const GOAL_NAME: Record<GoalId, string> = {
  sleepMinutes: 'Sleep',
  steps: 'Steps',
  exerciseDays: 'Exercise',
  foodPoints: 'Food points',
  protein: 'Protein',
  fiber: 'Fiber',
  starch: 'Starch',
  fun: 'Fun foods',
  milk: 'Milk or curd',
  water: 'Water',
};

interface Look {
  tone: Tone;
  tape: Tape;
  unit?: (value: number) => string;
  /** Digits after the point when typing. Missing where typing makes no sense. */
  decimals?: number;
  /** The part of the food guide about it. An empty one is the guide as a whole. */
  guide?: string;
}

const servings = (id: string): Look => ({
  tone: 'food',
  tape: TAPES.servings,
  unit: (n) => (n === 1 ? 'serving' : 'servings'),
  decimals: 1,
  guide: `#${id}`,
});

const LOOK: Record<GoalId, Look> = {
  sleepMinutes: { tone: 'sleep', tape: TAPES.time },
  steps: { tone: 'steps', tape: TAPES.steps, unit: () => 'steps', decimals: 0 },
  exerciseDays: { tone: 'exercise', tape: TAPES.days, unit: (n) => (n === 1 ? 'day a week' : 'days a week'), decimals: 0 },
  foodPoints: { tone: 'food', tape: TAPES.points, unit: () => 'points', decimals: 0, guide: '' },
  protein: servings('protein'),
  fiber: servings('fiber'),
  starch: servings('starch'),
  fun: servings('fun'),
  milk: servings('milk'),
  water: { tone: 'food', tape: TAPES.litres, unit: (n) => (n === 1 ? 'litre' : 'litres'), decimals: 2, guide: '#water' },
};

/** One goal: the number, the ruler, and what counts as on target with it. */
export function GoalSheet({ id, open, onClose }: { id: GoalId; open: boolean; onClose: () => void }) {
  const { targets } = useMe();
  const [value, setValue] = useState(targets[id]);
  const { state, run } = useSaver(onClose);
  const { tone, tape, unit, decimals, guide } = LOOK[id];
  const { min, max } = GOAL_LIMITS[id];
  const name = GOAL_NAME[id];
  const text = id === 'sleepMinutes' ? formatMinutes(value) : formatNumber(value);
  const change = (next: number) => setValue(fitGoal(id, next));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${name} goal`}
      footer={<SaveButton state={state} onClick={() => void run({ kind: 'targets', targets: { ...targets, [id]: value } })} />}
    >
      <div className="flex flex-col gap-6 pt-4">
        <BigNumber
          text={text}
          unit={unit?.(value)}
          edit={decimals === undefined ? undefined : { value, min, max, decimals, label: `${name} goal, as a number`, onChange: change }}
        />
        <Stepper name={name} value={value} valueText={`${text} ${unit?.(value) ?? ''}`.trim()} min={min} max={max} tape={tape} tone={tone} onChange={change} />
        <p className="min-h-[2lh] text-soft">{onTarget(id, value)}</p>
      </div>
      {guide !== undefined && (
        <Link to={`/food${guide}`} className="press mt-1 flex min-h-12 items-center gap-2 font-medium text-soft underline decoration-edge underline-offset-4">
          Open the food guide
          <ArrowRightIcon weight="bold" aria-hidden />
        </Link>
      )}
    </Sheet>
  );
}
