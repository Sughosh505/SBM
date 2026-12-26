import { useState } from 'react';
import { useMe } from '@/data/me';
import { useSaver } from '@/data/saver';
import { goalText, isStandard, type GoalId } from '@/domain/goals';
import { DEFAULT_TARGETS } from '@/domain/types';
import { Button } from '@/ui/Button';
import { SaveButton } from '@/ui/SaveButton';
import { Sheet } from '@/ui/Sheet';
import { TONE, type Tone } from '@/ui/tone';
import { GoalSheet, GOAL_NAME } from './GoalSheet';
import { List, Row, SubPage, Waiting } from './parts';

const MAIN: { id: GoalId; tone: Tone }[] = [
  { id: 'sleepMinutes', tone: 'sleep' },
  { id: 'steps', tone: 'steps' },
  { id: 'exerciseDays', tone: 'exercise' },
];
const FOOD: GoalId[] = ['foodPoints', 'protein', 'fiber', 'starch', 'fun', 'milk', 'water'];

/** The ten goals, each changed on its own. */
export function Goals() {
  const { targets } = useMe();
  // A new number with every opening, so a sheet starts from what is saved now.
  const [sheet, setSheet] = useState<{ id: GoalId | 'standard'; n: number; open: boolean }>({ id: 'sleepMinutes', n: 0, open: false });
  const show = (id: GoalId | 'standard') => setSheet((s) => ({ id, n: s.n + 1, open: true }));
  const close = () => setSheet((s) => ({ ...s, open: false }));

  const row = (id: GoalId, tone: Tone) => (
    <Row
      key={id}
      mark={<span aria-hidden className={`h-5 w-1 shrink-0 rounded-full ${TONE[tone].fill}`} />}
      label={GOAL_NAME[id]}
      value={goalText(id, targets[id])}
      onClick={() => show(id)}
    />
  );

  return (
    <SubPage title="Goals">
      <p className="mt-1.5 text-soft">A new goal counts from the next check-in, and days gone by keep the goals they had.</p>
      <Waiting />
      <List className="mt-5">{MAIN.map((g) => row(g.id, g.tone))}</List>
      <h2 className="mt-7 font-semibold">Food</h2>
      <List>{FOOD.map((id) => row(id, 'food'))}</List>
      {!isStandard(targets) && (
        <Button look="bare" className="mt-4" onClick={() => show('standard')}>
          Back to the standard goals
        </Button>
      )}
      {sheet.id === 'standard' ? (
        <Standard key={sheet.n} open={sheet.open} onClose={close} />
      ) : (
        <GoalSheet key={sheet.n} id={sheet.id} open={sheet.open} onClose={close} />
      )}
    </SubPage>
  );
}

/** Asks before all ten are put back. */
function Standard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, run } = useSaver(onClose);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Back to the standard goals?"
      footer={
        <div className="flex flex-col gap-2">
          <SaveButton state={state} label="Use the standard goals" onClick={() => void run({ kind: 'targets', targets: DEFAULT_TARGETS })} />
          <Button look="bare" disabled={state !== 'rest' && state !== 'failed'} onClick={onClose}>
            Keep my goals
          </Button>
        </div>
      }
    >
      <p className="pt-1 text-soft">All ten goals go back to the ones SBM started with. Days gone by keep the goals they had.</p>
    </Sheet>
  );
}
