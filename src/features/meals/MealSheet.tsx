import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useSaver } from '@/data/saver';
import { formatNumber } from '@/domain/format';
import { emptyMeal, isEmpty, MAIN_MEALS, mealName, MOST, SERVING_NAME, SERVING_STEP } from '@/domain/meals';
import { SERVINGS, type Meal } from '@/domain/types';
import { tap } from '@/native/haptics';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Roll } from '@/ui/Roll';
import { SaveButton } from '@/ui/SaveButton';
import { Sheet } from '@/ui/Sheet';
import { Hold } from '@/ui/Stepper';

/** The servings of one meal. */
export function MealSheet({ start, open, onClose }: { start: Meal; open: boolean; onClose: () => void }) {
  const [meal, setMeal] = useState(start);
  const { state, run } = useSaver(onClose);
  const added = !isEmpty(start);
  const own = !MAIN_MEALS.some((id) => id === start.meal);
  const busy = state === 'busy' || state === 'done';

  const save = () => void run({ kind: 'meal', meal: own ? { ...meal, name: meal.name?.trim() || 'Snack' } : meal });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={own && !added ? 'Another meal' : mealName(start)}
      footer={
        <div className="flex flex-col gap-2">
          <SaveButton state={state} disabled={isEmpty(meal)} onClick={save} />
          {added && (
            <Button look="bare" disabled={busy} onClick={() => void run({ kind: 'meal', meal: emptyMeal(start.day, start.meal) })}>
              Remove this meal
            </Button>
          )}
        </div>
      }
    >
      {own && <Field label="Name" value={meal.name ?? ''} maxLength={40} autoComplete="off" onChange={(e) => setMeal({ ...meal, name: e.target.value })} className="mt-2" />}
      <ul>
        {SERVINGS.map((id) => {
          const name = SERVING_NAME[id];
          const move = (by: number) => {
            tap();
            setMeal((m) => ({ ...m, [id]: Math.min(MOST, Math.max(0, m[id] + by)) }));
          };
          return (
            <li key={id} className="flex min-h-16 items-center gap-3 border-line py-1.5 not-first:border-t">
              <span className="min-w-0 flex-1">{name}</span>
              <Hold label={`Less ${name.toLowerCase()}`} disabled={meal[id] <= 0} act={() => move(-SERVING_STEP)} className="size-12">
                <MinusIcon weight="bold" />
              </Hold>
              <output aria-label={`${name} servings`} className="w-12 text-center">
                <Roll text={formatNumber(meal[id])} still className="text-xl font-semibold" />
              </output>
              <Hold label={`More ${name.toLowerCase()}`} disabled={meal[id] >= MOST} act={() => move(SERVING_STEP)} className="size-12">
                <PlusIcon weight="bold" />
              </Hold>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
