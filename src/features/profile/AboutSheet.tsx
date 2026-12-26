import { useState, type FormEvent } from 'react';
import { useMe } from '@/data/me';
import { useSaver, type Saving } from '@/data/saver';
import { cleanName, HEIGHT_RANGE, NAME_MAX } from '@/domain/goals';
import { formatKg } from '@/domain/format';
import { latestWeight, startingWeight, WEIGHT_RANGE } from '@/domain/weight';
import { BigNumber } from '@/ui/BigNumber';
import { Field } from '@/ui/Field';
import { SaveButton } from '@/ui/SaveButton';
import { Sheet } from '@/ui/Sheet';
import { Stepper } from '@/ui/Stepper';
import { TAPES } from '@/ui/tapes';

export type Detail = 'name' | 'height' | 'goal';

interface Props {
  what: Detail;
  open: boolean;
  onClose: () => void;
}

/** One thing about the person, changed in a sheet that closes once it is saved. */
export function AboutSheet({ what, ...rest }: Props) {
  if (what === 'name') return <Name {...rest} />;
  return what === 'height' ? <Height {...rest} /> : <GoalWeight {...rest} />;
}

type Own = Omit<Props, 'what'>;

const save = (state: Saving, onClick: () => void, disabled?: boolean) => <SaveButton state={state} onClick={onClick} disabled={disabled} />;

function Name({ open, onClose }: Own) {
  const { profile } = useMe();
  const [name, setName] = useState(profile.name);
  const { state, run } = useSaver(onClose);
  const clean = cleanName(name);
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (clean && state === 'rest') void run({ kind: 'profile', patch: { name: clean } });
  };
  return (
    <Sheet open={open} onClose={onClose} title="Your name" footer={save(state, () => send(), !clean)}>
      <form onSubmit={send} className="pt-2">
        <Field
          label="Name"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          enterKeyHint="done"
          error={clean ? null : `Write a name of 1 to ${NAME_MAX} letters.`}
          onChange={(e) => setName(e.target.value)}
        />
      </form>
    </Sheet>
  );
}

function Height({ open, onClose }: Own) {
  const { profile } = useMe();
  const [cm, setCm] = useState(Math.round(profile.heightCm ?? 165));
  const { state, run } = useSaver(onClose);
  return (
    <Sheet open={open} onClose={onClose} title="Height" footer={save(state, () => void run({ kind: 'profile', patch: { heightCm: cm } }))}>
      <div className="flex flex-col gap-6 pt-4 pb-2">
        <BigNumber text={String(cm)} unit="cm" edit={{ value: cm, ...HEIGHT_RANGE, decimals: 0, label: 'Height in cm', onChange: setCm }} />
        <Stepper name="Height" value={cm} valueText={`${cm} cm`} {...HEIGHT_RANGE} tape={TAPES.cm} tone="steps" onChange={setCm} />
        <p className="text-soft">Used for one thing: working out your BMI.</p>
      </div>
    </Sheet>
  );
}

function GoalWeight({ open, onClose }: Own) {
  const { profile, weights } = useMe();
  const [kg, setKg] = useState(profile.goalWeightKg ?? latestWeight(weights)?.kg ?? profile.startWeightKg ?? 70);
  const { state, run } = useSaver(onClose);
  // Someone who skipped their weight at setup may have weighed in since. The road starts there.
  const start = startingWeight(profile.startWeightKg, weights);
  const patch = { goalWeightKg: kg, ...(profile.startWeightKg === null && start !== null && { startWeightKg: start }) };
  return (
    <Sheet open={open} onClose={onClose} title="Goal weight" footer={save(state, () => void run({ kind: 'profile', patch }))}>
      <div className="flex flex-col gap-6 pt-4 pb-2">
        <BigNumber text={formatKg(kg)} unit="kg" edit={{ value: kg, min: WEIGHT_RANGE.min, max: WEIGHT_RANGE.max, decimals: 1, label: 'Goal weight in kg', onChange: setKg }} />
        <Stepper name="Goal weight" value={kg} valueText={`${formatKg(kg)} kg`} min={WEIGHT_RANGE.min} max={WEIGHT_RANGE.max} tape={TAPES.kg} tone="steps" onChange={setKg} />
        <p className="text-soft">You get there in small steps, about 5% at a time.</p>
      </div>
    </Sheet>
  );
}
