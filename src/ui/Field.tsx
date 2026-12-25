import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { clsx } from 'clsx';
import { useId, useState, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string | null;
}

export function Field({ label, hint, error, type = 'text', className, ...rest }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === 'password';
  const note = error ?? hint;
  return (
    <div className={clsx('mb-3', className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-soft">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={secret && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={clsx(
            'h-14 w-full rounded-field border bg-tile px-4 text-base text-text outline-offset-0 placeholder:text-quiet',
            secret && 'pr-14',
            error ? 'border-fault' : 'border-edge',
          )}
          {...rest}
        />
        {secret && (
          <button
            type="button"
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            onClick={() => setShown((s) => !s)}
            className="absolute inset-y-1 right-1 grid w-12 place-content-center rounded-full text-xl text-quiet"
          >
            {shown ? <EyeSlashIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
      <p id={`${id}-note`} className={clsx('mt-1.5 min-h-[1lh] text-sm', error ? 'text-fault' : 'text-quiet')}>
        {note}
      </p>
    </div>
  );
}
