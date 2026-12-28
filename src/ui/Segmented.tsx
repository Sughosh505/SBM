import { clsx } from 'clsx';
import { useId } from 'react';
import { tap } from '@/native/haptics';
import { slideX } from './slide';

interface Props<T extends string> {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Two or three views of the same page. The light pill glides to the chosen one, as in the tab bar. */
export function Segmented<T extends string>({ legend, options, value, onChange, className }: Props<T>) {
  const id = useId();
  return (
    <fieldset className={clsx('relative grid auto-cols-fr grid-flow-col rounded-full glass p-1', className)}>
      <legend className="sr-only">{legend}</legend>
      <span
        aria-hidden
        className="slide spring-snap absolute inset-y-1 left-1 rounded-full bg-text"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, ...slideX(`${options.findIndex((o) => o.value === value) * 100}%`) }}
      />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <label
            key={o.value}
            className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-full px-4 outline-offset-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-text"
          >
            <input
              type="radio"
              name={id}
              value={o.value}
              checked={on}
              onChange={() => {
                tap();
                onChange(o.value);
              }}
              className="absolute inset-0 z-1 size-full cursor-pointer appearance-none opacity-0"
            />
            <span className={clsx('relative font-medium whitespace-nowrap', on ? 'text-page' : 'text-soft')}>{o.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
