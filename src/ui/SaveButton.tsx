import type { Saving } from '@/data/saver';
import { Button } from './Button';

interface Props {
  state: Saving;
  onClick: () => void;
  disabled?: boolean;
  /** What it says before it is pressed, where "Save" would not say enough. */
  label?: string;
}

/** Says that it saves, then that it is saved, with a tick that draws itself. */
export function SaveButton({ state, onClick, disabled, label = 'Save' }: Props) {
  return (
    <>
      {state === 'failed' && (
        <p role="alert" className="text-fault">
          That could not be saved. Try again in a minute.
        </p>
      )}
      <Button busy={state === 'busy'} done={state === 'done'} disabled={disabled} onClick={onClick}>
        {state === 'busy' ? 'Saving' : state === 'done' ? 'Saved' : label}
      </Button>
    </>
  );
}
