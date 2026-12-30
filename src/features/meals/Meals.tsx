import { CheckCircleIcon, MinusIcon, PlusCircleIcon, PlusIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useNow } from '@/app/now';
import { useMe } from '@/data/me';
import { toDay, type Day } from '@/domain/day';
import { formatNumber } from '@/domain/format';
import { goalsOn } from '@/domain/history';
import { addUp, apart, emptyMeal, extras, GLASS, isEmpty, MAIN_MEALS, mealDays, mealName, mealText, MOST, nextExtra, SERVING_NAME } from '@/domain/meals';
import { SERVINGS, type CheckIn, type EatenId, type Meal, type Serving, type Targets } from '@/domain/types';
import { glasses } from '@/domain/verdict';
import { tap } from '@/native/haptics';
import { Button } from '@/ui/Button';
import { Roll } from '@/ui/Roll';
import { Segmented } from '@/ui/Segmented';
import { slideX } from '@/ui/slide';
import { Glass } from '../checkin/Glass';
import { List, Row, Waiting } from '../profile/parts';
import { MealSheet } from './MealSheet';

/** What was eaten, added after each meal. It adds up by itself and fills in the check-in. */
export function Meals() {
  const { history, meals, profile } = useMe();
  const now = useNow();
  const today = toDay(now);
  const days = mealDays(now, profile.firstDay);
  const [picked, setPicked] = useState<'today' | 'yesterday'>('today');
  // Yesterday is gone from the choices once its check-in has closed.
  const day = picked === 'yesterday' && days.length > 1 ? days[0]! : today;
  // A new number with every opening, so a sheet starts from what is saved now.
  const [sheet, setSheet] = useState<{ meal: Meal; n: number; open: boolean }>({ meal: emptyMeal(today, 'breakfast'), n: 0, open: false });
  const show = (meal: Meal) => setSheet((s) => ({ meal, n: s.n + 1, open: true }));

  const mine = meals.filter((m) => m.day === day);
  const total = addUp(mine);
  const goals = goalsOn(history, day, today);
  const free = nextExtra(mine);
  const checkIn = history.byDay.get(day);
  const listed = [...MAIN_MEALS.map((id) => mine.find((m) => m.meal === id) ?? emptyMeal(day, id)), ...extras(mine)];

  return (
    <main className="mx-auto max-w-md px-5 pt-(--edge-top)">
      <h1 className="pt-4 text-2xl leading-tight font-semibold tracking-tight">Meals</h1>
      <p className="mt-1.5 text-soft">Add what you had after each meal. It adds up by itself and fills in your check-in.</p>
      <Waiting />
      {days.length > 1 && (
        <Segmented
          legend="Day"
          className="mt-5"
          options={[
            { value: 'yesterday', label: 'Yesterday' },
            { value: 'today', label: 'Today' },
          ]}
          value={day === today ? 'today' : 'yesterday'}
          onChange={setPicked}
        />
      )}

      <section aria-labelledby="total" className="mt-5 rounded-tile glass px-5 py-4">
        <h2 id="total" className="font-semibold">
          {day === today ? 'Today so far' : 'All of yesterday'}
        </h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
          {SERVINGS.map((id) => (
            <Total key={id} id={id} value={total[id]} goals={goals} />
          ))}
        </dl>
        {checkIn && <Saved checkIn={checkIn} differs={apart(checkIn, history.eaten.get(day))} />}
      </section>

      <List className="mt-2.5">
        {listed.map((m) => (
          <Row
            key={m.meal}
            mark={
              isEmpty(m) ? (
                <PlusCircleIcon className="shrink-0 text-2xl text-edge" aria-hidden />
              ) : (
                <CheckCircleIcon weight="fill" className="shrink-0 text-2xl text-food" aria-hidden />
              )
            }
            label={mealName(m)}
            note={mealText(m) || 'Nothing added yet'}
            onClick={() => show(m)}
          />
        ))}
      </List>
      {free && (
        <Button look="quiet" icon={<PlusIcon weight="bold" aria-hidden />} className="mt-2.5" onClick={() => show(emptyMeal(day, free, 'Snack'))}>
          Add another meal
        </Button>
      )}

      <Water key={day} day={day} litres={total.water} goal={goals.water} />
      <MealSheet key={sheet.n} start={sheet.meal} open={sheet.open} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </main>
  );
}

function Total({ id, value, goals }: { id: Serving; value: number; goals: Targets }) {
  const goal = goals[id];
  const share = goal > 0 ? Math.min(1, value / goal) : value > 0 ? 1 : 0;
  return (
    <div className="col-span-full grid grid-cols-subgrid items-center">
      <dt className="text-soft">{SERVING_NAME[id]}</dt>
      <dd aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
        <span className="slide spring-fill block size-full rounded-full bg-food" style={slideX(`${(share - 1) * 101}%`)} />
      </dd>
      <dd className="text-right whitespace-nowrap text-quiet">
        <Roll text={formatNumber(value)} still className="text-base font-semibold text-text" />
        {id === 'fun' || id === 'milk' ? ', up to ' : ' of '}
        {formatNumber(goal)}
      </dd>
    </div>
  );
}

const NAME: Record<EatenId, string> = { ...SERVING_NAME, water: 'Water' };
const and = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]!);

/** Whether the check-in of this day, which is saved already, goes along with the meals. */
function Saved({ checkIn, differs }: { checkIn: CheckIn; differs: EatenId[] }) {
  if (!differs.length && !checkIn.fromMeals?.length) return null;
  return (
    <p className="mt-3 border-t border-line pt-3 text-sm text-soft">
      {differs.length
        ? `Your check-in keeps the number you set there for ${and(differs.map((id) => NAME[id].toLowerCase()))}.`
        : 'Your check-in is saved, and follows what you add here.'}
    </p>
  );
}

/** One count for the whole day, a glass at a time. */
function Water({ day, litres, goal }: { day: Day; litres: number; goal: number }) {
  const { save } = useMe();
  const [problem, setProblem] = useState(false);
  // Two quick taps count as two, also before the first one is back on screen.
  const latest = useRef(litres);
  useEffect(() => {
    latest.current = litres;
  }, [litres]);

  const add = (direction: 1 | -1) => {
    const water = Math.min(MOST, Math.max(0, latest.current + direction * GLASS));
    if (water === latest.current) return;
    latest.current = water;
    tap();
    setProblem(false);
    save({ kind: 'meal', meal: { ...emptyMeal(day, 'water'), water } }).catch(() => setProblem(true));
  };
  const round = 'press grid size-13 place-content-center rounded-full bg-raised text-xl';

  return (
    <section aria-labelledby="water" className="mt-2.5 rounded-tile glass px-5 py-4">
      <div className="flex items-center gap-4">
        <Glass share={litres / goal} className="h-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id="water" className="font-semibold">
            Water
          </h2>
          <p className="mt-1 text-sm text-quiet">
            <Roll text={formatNumber(litres)} still className="text-2xl font-semibold text-text" /> of {formatNumber(goal)} {goal === 1 ? 'litre' : 'litres'}
          </p>
          <p className="mt-0.5 text-sm text-quiet">{litres > 0 ? glasses(litres) : 'A glass is 250 ml'}</p>
        </div>
      </div>
      {problem && (
        <p role="alert" className="mt-3 text-fault">
          That could not be saved. Try again in a minute.
        </p>
      )}
      <div className="mt-3 flex gap-2.5">
        <button type="button" aria-label="One glass less" disabled={litres <= 0} onClick={() => add(-1)} className={round}>
          <MinusIcon weight="bold" aria-hidden />
        </button>
        <button type="button" disabled={litres >= MOST} onClick={() => add(1)} className="press flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-raised px-4 font-semibold">
          Add a glass
          <PlusIcon weight="bold" aria-hidden />
        </button>
      </div>
    </section>
  );
}
