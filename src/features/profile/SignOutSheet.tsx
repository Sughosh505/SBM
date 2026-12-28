import { useState } from 'react';
import { useMe, useWaiting } from '@/data/me';
import { signOut } from '@/data/session';
import { dropDraft } from '@/features/checkin/draft';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';

/** Asks first. Answers that are only on this phone go with it, so they can be sent from here. */
export function SignOutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, refresh, forget } = useMe();
  const waiting = useWaiting();
  // Whether there was something to send when the sheet opened, to say that it went.
  const [unsent] = useState(waiting > 0);
  const [sending, setSending] = useState(false);
  const [tried, setTried] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const send = async () => {
    setSending(true);
    await refresh();
    setSending(false);
    setTried(true);
  };
  const out = async () => {
    setLeaving(true);
    forget();
    dropDraft(profile.id);
    await signOut();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Sign out?"
      footer={
        <div className="flex flex-col gap-2">
          {waiting > 0 && (
            <Button busy={sending} disabled={leaving} onClick={() => void send()}>
              Send them first
            </Button>
          )}
          <Button look={waiting > 0 ? 'bare' : 'light'} busy={leaving} disabled={sending} onClick={() => void out()}>
            {waiting > 0 ? 'Sign out and lose them' : 'Sign out'}
          </Button>
          <Button look="bare" disabled={leaving} onClick={onClose}>
            Stay signed in
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pt-1 text-soft">
        {waiting > 0 ? (
          <p>Some answers have not been sent yet. If you sign out now they are lost.</p>
        ) : (
          <p>{unsent && 'Everything is sent. '}To come back you need your email and password.</p>
        )}
        {waiting > 0 && tried && !sending && (
          <p role="alert" className="text-fault">
            That did not work. Check the internet and try again.
          </p>
        )}
      </div>
    </Sheet>
  );
}
