import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { useState } from 'react';
import { timeWay, useWay } from '@/app/way';
import { addDays, type Day } from '@/domain/day';
import { formatNumber, weekLabel, weekRange } from '@/domain/format';
import { Bmi as RealBmi } from '@/features/stats/Bmi';
import { drawAgain } from '@/features/stats/drawn';
import { Arrive } from '@/ui/Arrive';
import { Button, IconButton } from '@/ui/Button';
import { Roll } from '@/ui/Roll';
import { Segmented } from '@/ui/Segmented';
import { Tick } from '@/ui/Tick';
import { TONE, type Tone } from '@/ui/tone';

const PILLARS: Tone[] = ['sleep', 'steps', 'exercise', 'food'];
const Row = ({ children }: { children: string }) => <span className="flex min-h-13 items-center justify-between rounded-field glass px-4">{children}</span>;

export function Bmi() {
  useState(drawAgain);
  return (
    <div className="p-3">
      <RealBmi value={23.4} kg={63.7} heightCm={165} />
    </div>
  );
}

export function PageOpens() {
  const [open, setOpen] = useState(false);
  const way = useWay(open, (_, to) => (to ? 1 : -1));
  return (
    <Arrive key={String(open)} way={way} className="p-5">
      {open ? (
        <>
          <IconButton label="Back" onClick={() => setOpen(false)} className="-ml-3">
            <CaretLeftIcon weight="bold" />
          </IconButton>
          <p className="mb-4 text-2xl font-semibold tracking-tight">Goals</p>
          <div className="flex flex-col gap-2.5">
            <Row>Sleep</Row>
            <Row>Steps</Row>
          </div>
        </>
      ) : (
        <>
          <p className="mb-4 text-2xl font-semibold tracking-tight">Profile</p>
          <button type="button" onClick={() => setOpen(true)} className="press flex min-h-14 w-full items-center justify-between rounded-field glass px-4 font-medium">
            Goals <CaretRightIcon weight="bold" className="text-quiet" />
          </button>
        </>
      )}
    </Arrive>
  );
}

export function Views() {
  const [view, setView] = useState<'effort' | 'progress'>('effort');
  const way = useWay(view, (_, to) => (to === 'progress' ? 1 : -1));
  return (
    <div className="p-5">
      <Segmented legend="What to show" options={[{ value: 'effort', label: 'Effort' }, { value: 'progress', label: 'Progress' }]} value={view} onChange={setView} />
      <Arrive key={view} way={way} className="mt-4 flex flex-col gap-2.5">
        {(view === 'effort' ? ['Day score', 'Sleep', 'Steps'] : ['Weight', 'Badges']).map((name) => (
          <Row key={name}>{name}</Row>
        ))}
      </Arrive>
    </div>
  );
}

const NOW = new Date(2026, 11, 26, 20);
const THIS: Day = '2026-12-21';
export function WeekName() {
  const [back, setBack] = useState(0);
  const monday = addDays(THIS, -7 * back);
  const way = useWay(monday, timeWay);
  return (
    <div className="flex h-full items-center justify-between p-5">
      <IconButton label="Earlier week" onClick={() => setBack(back + 1)}>
        <CaretLeftIcon weight="bold" />
      </IconButton>
      <Arrive key={monday} way={way} from={20} className="text-center">
        <p className="text-xl leading-tight font-semibold tracking-tight">{weekLabel(monday, NOW)}</p>
        <p className="text-sm text-quiet">{weekRange(monday)}</p>
      </Arrive>
      <IconButton label="Later week" disabled={!back} onClick={() => setBack(back - 1)}>
        <CaretRightIcon weight="bold" />
      </IconButton>
    </div>
  );
}

export function GoalOnHome() {
  const [steps, setSteps] = useState(11_640);
  const goal = 12_000;
  return (
    <div className="flex h-full flex-col justify-center gap-5 p-5">
      <div className="rounded-tile glass p-4 glow-steps">
        <p className="flex items-baseline justify-between">
          <span className="font-medium">Steps</span>
          <span className="text-sm text-quiet">
            {steps >= goal && <Tick delay={0.3} className="mr-1.5 inline align-[-0.12em] text-base text-steps" />}of {formatNumber(goal)}
          </span>
        </p>
        <Roll text={formatNumber(steps)} still className="mt-2 text-4xl font-semibold" />
      </div>
      <Button look="light" onClick={() => setSteps(steps >= goal ? 11_640 : steps + 210)}>
        {steps >= goal ? 'Start again' : 'Walk a little'}
      </Button>
    </div>
  );
}

export function DotsLight() {
  return (
    <div className="grid h-full place-content-center">
      <div className="grid justify-items-center gap-2 rounded-field glass px-6 py-5">
        <span className="text-sm text-quiet">F</span>
        <span className="font-mono font-medium">25</span>
        <span aria-hidden className="grid grid-cols-2 gap-1.5">
          {PILLARS.map((p, i) => (
            <span key={p} className="size-3 rounded-full bg-line">
              <span className={clsx('light-up block size-full rounded-full', TONE[p].fill)} data-fresh="" style={{ transitionDelay: `${0.85 + i * 0.13}s` }} />
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export function AnswerLights() {
  const [n, setN] = useState(0);
  return (
    <div className="flex h-full flex-col justify-center gap-5 p-5">
      <ul className="overflow-hidden rounded-tile glass">
        {[['Protein', '3.5 servings'], ['Water', `${2 + (n % 4) / 4} litres`], ['Milk or curd', '1 serving']].map(([name, answer]) => (
          <li key={name} className="relative flex min-h-15 items-center justify-between border-line px-5 not-first:border-t">
            {name === 'Water' && n > 0 && <span key={n} aria-hidden className="lit absolute inset-0 bg-text/15" />}
            <span className="text-soft">{name}</span>
            <span className="font-semibold">{answer}</span>
          </li>
        ))}
      </ul>
      <Button look="light" onClick={() => setN(n + 1)}>
        Change the water
      </Button>
    </div>
  );
}
