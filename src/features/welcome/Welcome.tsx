import { ArrowRightIcon, CheckIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useNow } from '@/app/now';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { formatKg } from '@/domain/format';
import { goalText, type GoalId } from '@/domain/goals';
import { WEIGHT_RANGE } from '@/domain/weight';
import { BigNumber } from '@/ui/BigNumber';
import { Button } from '@/ui/Button';
import { Flow, QuestionTitle } from '@/ui/Flow';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import { TONE } from '@/ui/tone';
import { GOAL_NAME, GoalPicker, GoalSheet } from '../profile/GoalSheet';
import { List, Row } from '../profile/parts';

type MainGoal = 'sleepMinutes' | 'steps' | 'exerciseDays';
type Step = MainGoal | 'food' | 'height' | 'weight' | 'goal';

const GOALS: MainGoal[] = ['sleepMinutes', 'steps', 'exerciseDays'];
const isMain = (step: Step): step is MainGoal => (GOALS as Step[]).includes(step);
const FOOD: GoalId[] = ['foodPoints', 'protein', 'fiber', 'starch', 'fun', 'milk', 'water'];

/** The first setup: the person's own goals, then a few optional numbers about them. */
export function Welcome() {
  const { profile, targets, save } = useMe();
  const now = useNow();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('sleepMinutes');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [goals, setGoals] = useState(targets);
  const [height, setHeight] = useState(165);
  const [weight, setWeight] = useState(70);
  const [goal, setGoal] = useState<number | null>(null);
  const [skipped, setSkipped] = useState<{ height?: boolean; weight?: boolean }>({});
  const [busy, setBusy] = useState(false);
  if (profile.ready && !busy) return <Navigate to="/" replace />;

  const steps: Step[] = [...GOALS, 'food', 'height', 'weight', ...(skipped.weight ? [] : ['goal' as const])];
  const index = steps.indexOf(step);
  const go = (to: Step, d: 1 | -1) => {
    setDirection(d);
    setStep(to);
  };

  const finish = async (answers: { weight: number | null; goal: number | null }) => {
    setBusy(true);
    if (answers.weight !== null) await save({ kind: 'weight', weight: { day: toDay(now), kg: answers.weight } }).catch(() => {});
    await save({
      kind: 'profile',
      patch: {
        heightCm: skipped.height ? null : height,
        startWeightKg: answers.weight,
        goalWeightKg: answers.goal,
        ready: true,
      },
    }).catch(() => {});
    navigate('/', { replace: true });
  };

  const next = <ArrowRightIcon weight="bold" />;
  const onward = (to: Step) => (
    <Button look="light" icon={next} onClick={() => go(to, 1)}>
      Next
    </Button>
  );
  // Each goal is saved as it is passed, so a setup that is broken off keeps what was chosen.
  const setGoalAt = (id: MainGoal) => (
    <Button
      look="light"
      icon={next}
      onClick={() => {
        if (goals[id] !== targets[id]) void save({ kind: 'targets', targets: { ...targets, [id]: goals[id] } }).catch(() => {});
        go(steps[steps.indexOf(id) + 1]!, 1);
      }}
    >
      Next
    </Button>
  );
  const footer = {
    sleepMinutes: setGoalAt('sleepMinutes'),
    steps: setGoalAt('steps'),
    exerciseDays: setGoalAt('exerciseDays'),
    food: onward('height'),
    height: (
      <>
        <Button look="light" icon={next} onClick={() => { setSkipped((s) => ({ ...s, height: false })); go('weight', 1); }}>
          Next
        </Button>
        <Button look="bare" onClick={() => { setSkipped((s) => ({ ...s, height: true })); go('weight', 1); }}>
          Skip
        </Button>
      </>
    ),
    weight: (
      <>
        <Button look="light" icon={next} onClick={() => { setSkipped((s) => ({ ...s, weight: false })); setGoal((g) => g ?? weight); go('goal', 1); }}>
          Next
        </Button>
        <Button look="bare" busy={busy} onClick={() => { setSkipped((s) => ({ ...s, weight: true })); void finish({ weight: null, goal: null }); }}>
          Skip
        </Button>
      </>
    ),
    goal: (
      <>
        <Button busy={busy} icon={<CheckIcon weight="bold" />} onClick={() => void finish({ weight, goal: goal === weight ? null : goal })}>
          Finish
        </Button>
        <Button look="bare" disabled={busy} onClick={() => void finish({ weight, goal: null })}>
          No goal weight
        </Button>
      </>
    ),
  }[step];

  return (
    <main>
      <Flow
        step={index}
        total={steps.length}
        id={step}
        direction={direction}
        onBack={index > 0 && !busy ? () => go(steps[index - 1]!, -1) : undefined}
        footer={footer}
      >
        {isMain(step) && (
          <>
            <QuestionTitle>{asking(step, profile.name)}</QuestionTitle>
            <GoalPicker id={step} value={goals[step]} onChange={(value) => setGoals((g) => ({ ...g, [step]: value }))} className="flex-1 justify-center gap-8 py-6" />
          </>
        )}
        {step === 'food' && <FoodGoals />}
        {step === 'height' && (
          <Amount title="How tall are you?" name="Height" unit="cm" text={String(height)} value={height} min={100} max={230} tape="cm" decimals={0} onChange={setHeight} note="Used for one thing: working out your BMI." />
        )}
        {step === 'weight' && (
          <Amount title="What do you weigh now?" name="Weight" unit="kg" text={formatKg(weight)} value={weight} min={WEIGHT_RANGE.min} max={WEIGHT_RANGE.max} tape="kg" decimals={1} onChange={setWeight} note="This is where your weight chart starts. Only you can see it." />
        )}
        {step === 'goal' && (
          <Amount title="What weight would you like to reach?" name="Goal weight" unit="kg" text={formatKg(goal ?? weight)} value={goal ?? weight} min={WEIGHT_RANGE.min} max={WEIGHT_RANGE.max} tape="kg" decimals={1} onChange={setGoal} note="You get there in small steps, about 5% at a time." />
        )}
      </Flow>
    </main>
  );
}

function asking(goal: MainGoal, name: string): string {
  switch (goal) {
    case 'sleepMinutes':
      return `Hello ${name}. How long do you want to sleep each night?`;
    case 'steps':
      return 'How many steps do you want to walk each day?';
    case 'exerciseDays':
      return 'How many days a week do you want to exercise?';
  }
}

/** Seven goals on one page, as most people keep the ones they start with. */
function FoodGoals() {
  const { targets } = useMe();
  const [sheet, setSheet] = useState<{ id: GoalId; n: number; open: boolean }>({ id: 'foodPoints', n: 0, open: false });
  return (
    <>
      <QuestionTitle>What are your food goals for a day?</QuestionTitle>
      <p className="mt-3 text-soft">These are a good start. Tap one to change it.</p>
      <List className="mt-5">
        {FOOD.map((id) => (
          <Row
            key={id}
            mark={<span aria-hidden className={`h-5 w-1 shrink-0 rounded-full ${TONE.food.fill}`} />}
            label={GOAL_NAME[id]}
            value={goalText(id, targets[id])}
            onClick={() => setSheet((s) => ({ id, n: s.n + 1, open: true }))}
          />
        ))}
      </List>
      <p className="mt-5 text-soft">You can change all your goals later in Profile.</p>
      <GoalSheet key={sheet.n} id={sheet.id} open={sheet.open} guided={false} onClose={() => setSheet((s) => ({ ...s, open: false }))} />
    </>
  );
}

interface AmountProps {
  title: string;
  name: string;
  unit: string;
  text: string;
  value: number;
  min: number;
  max: number;
  tape: 'cm' | 'kg';
  decimals: number;
  note: string;
  onChange: (value: number) => void;
}

function Amount({ title, name, unit, text, value, min, max, tape, decimals, note, onChange }: AmountProps) {
  return (
    <>
      <QuestionTitle>{title}</QuestionTitle>
      <div className="flex flex-1 flex-col justify-center gap-8 py-6">
        <BigNumber text={text} unit={unit} edit={{ value, min, max, decimals, label: `${name} in ${unit}`, onChange }} />
        <Stepper name={name} value={value} valueText={`${text} ${unit}`} min={min} max={max} tape={TAPES[tape]} tone="steps" onChange={onChange} />
        <p className="text-soft">{note}</p>
      </div>
    </>
  );
}
