import { useId, useLayoutEffect, useRef, useState } from 'react';

interface Props {
  /** The number as shown, such as "9,481". */
  text: string;
  unit?: string;
  /** Lets the person tap the number and type it. */
  edit?: { value: number; min: number; max: number; decimals: number; label: string; onChange: (value: number) => void };
}

const LOOK = 'figure text-5xl leading-none font-semibold';

/** The answer, as large as it goes. */
export function BigNumber({ text, unit, edit }: Props) {
  const [typing, setTyping] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const active = typing !== null;

  // The first key replaces the old number. Selected at once for a quick typer, and again a frame
  // later, because a tap puts the cursor in the text after the focus.
  useLayoutEffect(() => {
    if (!active) return;
    const el = field.current!;
    const before = el.value;
    el.select();
    const frame = requestAnimationFrame(() => el.value === before && el.select());
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const id = useId();
  if (!edit) {
    return (
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className={LOOK}>{text}</span>
        {unit && <span className="text-lg text-quiet">{unit}</span>}
      </p>
    );
  }
  const shown = typing ?? text;
  // Every key counts at once, so the chart and the button follow the typing.
  const type = (entry: string) => {
    setTyping(entry);
    const digits = entry.replace(/[^\d.]/g, '');
    const n = Number(digits);
    if (!digits || !Number.isFinite(n)) return;
    const factor = 10 ** edit.decimals;
    edit.onChange(Math.min(edit.max, Math.max(edit.min, Math.round(n * factor) / factor)));
  };
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      {/* The hidden copy gives the field exactly the width of its number. */}
      <span className="relative min-w-[1ch]">
        <span aria-hidden className={`${LOOK} invisible whitespace-pre`}>
          {shown}
        </span>
        <input
        ref={field}
        id={id}
        aria-label={edit.label}
        inputMode={edit.decimals ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        value={shown}
        onFocus={() => setTyping(String(edit.value))}
        onChange={(e) => type(e.target.value)}
        onBlur={() => setTyping(null)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        className={`${LOOK} absolute inset-y-0 left-0 w-[calc(100%+0.5ch)] border-0 bg-transparent p-0 underline decoration-line decoration-3 underline-offset-8 focus-visible:decoration-text focus-visible:outline-none`}
        />
      </span>
      {unit && (
        <label htmlFor={id} className="text-lg text-quiet">
          {unit}
        </label>
      )}
    </p>
  );
}
