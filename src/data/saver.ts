import { useEffect, useRef, useState } from 'react';
import { success } from '@/native/haptics';
import type { Change } from './changes';
import { useMe } from './me';
import type { SendResult } from './outbox';

/** On a slow connection nobody is kept waiting longer than this. What was typed is safe. */
const PATIENCE = 4_000;
/** Long enough to read "Saved". */
const SHOWN = 900;

export const inTime = (saving: Promise<SendResult>): Promise<SendResult> =>
  Promise.race([saving, new Promise<'offline'>((done) => setTimeout(done, PATIENCE, 'offline'))]);

export type Saving = 'rest' | 'busy' | 'done' | 'failed';

/** Saves something and says how it is going, for a SaveButton. */
export function useSaver(after?: () => void) {
  const { save } = useMe();
  const [state, setState] = useState<Saving>('rest');
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = async (change: Change) => {
    clearTimeout(timer.current);
    setState('busy');
    try {
      await inTime(save(change));
    } catch {
      setState('failed');
      return;
    }
    success();
    setState('done');
    timer.current = window.setTimeout(() => {
      setState('rest');
      after?.();
    }, SHOWN);
  };
  return { state, run };
}
