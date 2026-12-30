import { ForkKnifeIcon, QuestionIcon, WatchIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useMe } from '@/data/me';
import { addDays, weekOf } from '@/domain/day';
import { formatMinutes, formatNumber, HUNGER_LABEL } from '@/domain/format';
import { guide } from '@/domain/guide';
import { ask, formatAmount, type AmountQuestion, type ChoiceQuestion } from '@/domain/questions';
import type { Targets } from '@/domain/types';
import { glasses, verdict } from '@/domain/verdict';
import { workoutsText } from '@/domain/workouts';
import { BigNumber } from '@/ui/BigNumber';
import { Button } from '@/ui/Button';
import { Choices } from '@/ui/Choices';
import { DayBars } from '@/ui/DayBars';
import { QuestionTitle } from '@/ui/Flow';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import { Portions, Tips } from '../food/Portions';
import { follows, isEaten, seenValue, shownValue, type Seen, type Working } from './draft';
import { Glass } from './Glass';
import { choicesFor, HELP, QUESTION_TONE, SHORT } from './labels';
import { NightSky } from './NightSky';

interface AmountProps {
  q: AmountQuestion;
  working: Working;
  targets: Targets;
  now: Date;
  seen: Seen;
  onChange: (value: number) => void;
  onFollow: () => void;
}

const UNIT = { time: undefined, steps: undefined, servings: 'servings', litres: 'litres' } as const;

export function AmountStep({ q, working, targets, now, seen, onChange, onFollow }: AmountProps) {
  const { history } = useMe();
  const [help, setHelp] = useState(false);
  const { day } = working;
  const value = shownValue(working, q, targets, seen);
  const following = follows(working, q.id, seen);
  const counted = seenValue(q.id, seen);
  const Source = isEaten(q.id) ? ForkKnifeIcon : WatchIcon;
  const source = q.id === 'water' ? 'Meals' : isEaten(q.id) ? 'your meals' : 'your watch';
  const goal = targets[q.id];
  const { text, hit } = verdict(q.id, value, targets);
  const tone = QUESTION_TONE(q.id);
  const sleep = q.id === 'sleepMinutes';
  const topic = HELP[q.id];
  const unit = UNIT[q.unit];
  const shortGoal = q.unit === 'time' ? formatMinutes(goal) : `${formatNumber(goal)}${q.unit === 'litres' ? ' L' : ''}`;

  const bars = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(day, i - 6);
    const known = history.byDay.get(d)?.[q.id] ?? seenValue(q.id, { watch: history.health.get(d) });
    return { day: d, value: d === day ? value : known };
  });

  return (
    <>
      <div className="flex items-start gap-2">
        <QuestionTitle className="flex-1">{ask(q.id, day, now)}</QuestionTitle>
        {topic && (
          <button
            type="button"
            aria-label={`What counts as ${SHORT[q.id].toLowerCase()}?`}
            onClick={() => setHelp(true)}
            className="press mt-3 -mr-2 grid size-12 shrink-0 place-content-center rounded-full text-3xl text-soft"
          >
            <QuestionIcon />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-end gap-6 pt-6">
        <DayBars
          bars={bars}
          current={day}
          goal={goal}
          goalLabel={shortGoal}
          tone={tone}
          reached={hit ? (tone === 'food' ? 'tick' : 'star') : null}
          behind={sleep && <NightSky share={value / goal} />}
          summary={`${SHORT[q.id]} over the last seven days. Goal ${shortGoal}.`}
          className={sleep ? 'max-h-64 min-h-48 flex-1 pt-20' : 'max-h-52 min-h-32 flex-1'}
        />
        <div className="flex items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <BigNumber
            text={formatAmount(q, value)}
            unit={unit && value === 1 ? unit.slice(0, -1) : unit}
            edit={
              q.unit === 'time'
                ? undefined
                : { value, min: q.min, max: q.max, decimals: q.unit === 'steps' ? 0 : 2, label: `${SHORT[q.id]}, as a number`, onChange }
            }
          />
          <p className="mt-2 min-h-[2lh] text-soft">
            {q.unit === 'litres' && value > 0 && `That is ${glasses(value)}. `}
            {text}.
          </p>
        </div>
          {q.id === 'water' && <Glass share={value / goal} className="h-32 shrink-0" />}
        </div>
        <Stepper
          name={SHORT[q.id]}
          value={value}
          valueText={`${formatAmount(q, value)}${unit ? ` ${unit}` : ''}`}
          min={q.min}
          max={q.max}
          tape={TAPES[q.unit]}
          tone={tone}
          onChange={onChange}
        />
        {counted !== null && (
          <div className="-mt-3 flex min-h-12 items-center">
            {following ? (
              <p className="flex items-center gap-2 text-soft">
                <Source className="text-xl" aria-hidden />
                From {source}
              </p>
            ) : (
              <button type="button" onClick={onFollow} className="press flex min-h-12 items-center gap-2 rounded-full text-soft underline decoration-edge underline-offset-4">
                <Source className="text-xl" aria-hidden />
                Use {formatAmount(q, counted)} from {source}
              </button>
            )}
          </div>
        )}
      </div>
      {topic && (
        <Sheet open={help} onClose={() => setHelp(false)} title={guide(topic).name}>
          <Portions guide={guide(topic)} />
          <h3 className="mt-6 mb-3 text-lg font-semibold">Good to know</h3>
          <Tips guide={guide(topic)} />
          <Button look="light" className="mt-6" onClick={() => setHelp(false)}>
            Got it
          </Button>
        </Sheet>
      )}
    </>
  );
}

interface ChoiceProps {
  q: ChoiceQuestion;
  working: Working;
  value: string | null | undefined;
  targets: Targets;
  now: Date;
  seen: Seen;
  onChange: (value: string) => void;
}

export function ChoiceStep({ q, working, value, targets, now, seen, onChange }: ChoiceProps) {
  const { history } = useMe();
  const { day } = working;
  const workouts = q.id === 'exercise' || q.id === 'exerciseType' ? seen.watch?.workouts : null;
  const done = weekOf(day).filter((d) => d !== day && history.byDay.get(d)?.exercise === 'done').length;
  const room = 7 - targets.exerciseDays;
  const note = {
    exercise:
      `${done} of ${targets.exerciseDays} days done this week. ` +
      (room > 0 ? `A rest day keeps its star up to ${room} ${room === 1 ? 'time' : 'times'} a week.` : ''),
    exerciseType: undefined,
    intensity: undefined,
    hunger: `Feeling hungry for ${HUNGER_LABEL.short} or ${HUNGER_LABEL.medium} is right on target.`,
  }[q.id];
  const title = ask(q.id, day, now);
  return (
    <>
      <QuestionTitle>{title}</QuestionTitle>
      <div className="mt-6">
        <Choices name={q.id} legend={title} choices={choicesFor(q.id)} value={value ?? undefined} onChange={onChange} />
      </div>
      {!!workouts?.length && (
        <p className="mt-5 flex items-center gap-2 text-soft">
          <WatchIcon className="shrink-0 text-xl" aria-hidden />
          On your watch: {workoutsText(workouts)}
        </p>
      )}
      {note && <p className="mt-5 text-soft">{note}</p>}
    </>
  );
}

