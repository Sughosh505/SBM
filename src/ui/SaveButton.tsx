import type { Saving } from '@/data/saver';
import { Button } from './Button';

/** Says that it saves, then that it is saved, with a tick that draws itself. */
export function SaveButton({ state, onClick, disabled }: { state: Saving; onClick: () => void; disabled?: boolean }) {
  return (
    <>
      {state === 'failed' && (
        <p role="alert" className="text-fault">
          That could not be saved. Try again in a minute.
        </p>
      )}
      <Button busy={state === 'busy'} done={state === 'done'} disabled={disabled} onClick={onClick}>
        {state === 'busy' ? 'Saving' : state === 'done' ? 'Saved' : 'Save'}
      </Button>
    </>
  );
}
