import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { useEffect, useRef, type ReactNode } from 'react';
import { tap } from '@/native/haptics';
import { Ruler } from './Ruler';
import type { Tape } from './Ruler';
import type { Tone } from './tone';

interface Props {
  name: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  tape: Tape;
  tone: Tone;
  onChange: (value: number) => void;
}

/** The ruler with a minus and a plus button for the last bit of precision. */
export function Stepper(props: Props) {
  const { name, value, min, max, tape, onChange } = props;
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const nudge = (direction: 1 | -1) => {
    const at = latest.current / tape.step;
    const next = direction > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1;
    const to = Number(Math.min(max, Math.max(min, next * tape.step)).toFixed(3));
    if (to === latest.current) return;
    latest.current = to;
    tap();
    onChange(to);
  };

  return (
    <div className="flex items-start gap-2">
      <Hold label={`Less ${name.toLowerCase()}`} disabled={value <= min} act={() => nudge(-1)}>
        <MinusIcon weight="bold" />
      </Hold>
      <Ruler {...props} className="min-w-0 flex-1" />
      <Hold label={`More ${name.toLowerCase()}`} disabled={value >= max} act={() => nudge(1)}>
        <PlusIcon weight="bold" />
      </Hold>
    </div>
  );
}

interface HoldProps {
  label: string;
  disabled: boolean;
  act: () => void;
  className?: string;
  children: ReactNode;
}

/** Keeps going while it is held down, and speeds up. */
export function Hold({ label, disabled, act, className = 'size-14', children }: HoldProps) {
  const timer = useRef<number>(undefined);
  const held = useRef(false);
  const go = useRef(act);
  useEffect(() => {
    go.current = act;
  });
  const stop = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    held.current = false;
    let wait = 160;
    const again = () => {
      held.current = true;
      go.current();
      wait = Math.max(35, wait * 0.9);
      timer.current = window.setTimeout(again, wait);
    };
    timer.current = window.setTimeout(again, 420);
  };
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!held.current) act();
        held.current = false;
      }}
      className={clsx('press grid shrink-0 place-content-center rounded-full glass text-xl text-text', className)}
    >
      {children}
    </button>
  );
}
