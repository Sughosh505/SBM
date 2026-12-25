import { useId, useState } from 'react';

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
  const id = useId();
  if (!edit) {
    return (
      <p className="flex items-baseline gap-2">
        <span className={LOOK}>{text}</span>
        {unit && <span className="text-lg text-quiet">{unit}</span>}
      </p>
    );
  }
  const shown = typing ?? text;
  const commit = () => {
    const n = Number(typing?.replace(/[^\d.]/g, ''));
    if (typing !== null && typing.trim() !== '' && Number.isFinite(n)) {
      const factor = 10 ** edit.decimals;
      edit.onChange(Math.min(edit.max, Math.max(edit.min, Math.round(n * factor) / factor)));
    }
    setTyping(null);
  };
  return (
    <p className="flex items-baseline gap-2">
      {/* The hidden copy gives the field exactly the width of its number. */}
      <span className="relative min-w-[1ch]">
        <span aria-hidden className={`${LOOK} invisible whitespace-pre`}>
          {shown}
        </span>
        <input
        id={id}
        aria-label={edit.label}
        inputMode={edit.decimals ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        value={shown}
        onFocus={(e) => {
          setTyping(String(edit.value));
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onChange={(e) => setTyping(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') setTyping(null);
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
