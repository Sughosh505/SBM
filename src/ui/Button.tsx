import { CircleNotchIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Tick } from './Tick';

const LOOK = {
  main: 'bg-steps text-steps-ink',
  light: 'bg-text text-page',
  quiet: 'bg-tile text-text',
  bare: 'text-soft',
} as const;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: keyof typeof LOOK;
  busy?: boolean;
  /** Just saved: a tick draws itself. */
  done?: boolean;
  icon?: ReactNode;
}

export function Button({ look = 'main', busy = false, done = false, icon, className, children, disabled, ...rest }: Props) {
  return (
    <button
      type="button"
      className={clsx(
        'press flex min-h-14.5 w-full items-center justify-center gap-2.5 rounded-full px-6 py-3 text-lg font-semibold tracking-tight',
        LOOK[look],
        className,
      )}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {children}
      {busy ? <CircleNotchIcon weight="bold" className="animate-spin" aria-hidden /> : done ? <Tick className="text-2xl" /> : icon}
    </button>
  );
}

/** A round button that holds only an icon. The label is read aloud. */
export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={clsx('press grid size-12 shrink-0 place-content-center rounded-full text-2xl text-soft', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
