import { ArrowRightIcon, BarbellIcon, BowlFoodIcon, CheckIcon, FootprintsIcon, MoonStarsIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useNow } from '@/app/now';
import { useMe } from '@/data/me';
import { toDay } from '@/domain/day';
import { formatKg, formatMinutes, formatNumber } from '@/domain/format';
import { WEIGHT_RANGE } from '@/domain/weight';
import { BigNumber } from '@/ui/BigNumber';
import { Button } from '@/ui/Button';
import { Flow, QuestionTitle } from '@/ui/Flow';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';
import { TONE, type Tone } from '@/ui/tone';

type Step = 'goals' | 'height' | 'weight' | 'goal';

/** The first setup: what the goals are, then a few optional numbers about the person. */
export function Welcome() {
  const { profile, save } = useMe();
  const now = useNow();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('goals');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [height, setHeight] = useState(165);
  const [weight, setWeight] = useState(70);
  const [goal, setGoal] = useState<number | null>(null);
  const [skipped, setSkipped] = useState<{ height?: boolean; weight?: boolean }>({});
  const [busy, setBusy] = useState(false);
  if (profile.ready && !busy) return <Navigate to="/" replace />;

  const steps: Step[] = skipped.weight ? ['goals', 'height', 'weight'] : ['goals', 'height', 'weight', 'goal'];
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
  const footer = {
    goals: (
      <Button onClick={() => go('height', 1)} icon={next}>
        Sounds good
      </Button>
    ),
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
        {step === 'goals' && <Goals />}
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

function Goals() {
  const { profile, targets: t } = useMe();
  const rows: { tone: Tone; icon: React.ReactNode; name: string; goal: string }[] = [
    { tone: 'sleep', icon: <MoonStarsIcon weight="fill" />, name: 'Sleep', goal: `${formatMinutes(t.sleepMinutes)} a night` },
    { tone: 'steps', icon: <FootprintsIcon weight="fill" />, name: 'Steps', goal: `${formatNumber(t.steps)} a day` },
    { tone: 'exercise', icon: <BarbellIcon weight="fill" />, name: 'Exercise', goal: `${t.exerciseDays} days a week` },
    { tone: 'food', icon: <BowlFoodIcon weight="fill" />, name: 'Food', goal: `${t.foodPoints} points a day` },
  ];
  return (
    <>
      <QuestionTitle>Hello {profile.name}. These are your goals.</QuestionTitle>
      <ul className="mt-7 flex flex-col gap-2.5">
        {rows.map((r) => (
          <li key={r.name} className="flex min-h-18 items-center gap-4 rounded-tile bg-tile px-5 py-3">
            <span className={`text-2xl ${TONE[r.tone].icon}`} aria-hidden>
              {r.icon}
            </span>
            <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-lg font-medium">{r.name}</span>
              <span className="text-lg whitespace-nowrap text-soft tabular-nums">{r.goal}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-soft">You can change them any time in Profile.</p>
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
