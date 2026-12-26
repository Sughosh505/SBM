import { useState } from 'react';
import { Navigate } from 'react-router';
import { useNow } from '@/app/now';
import { fillPhone } from '@/data/phone';
import { tryOut, usePerson } from '@/data/session';
import { toDay } from '@/domain/day';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { AuthFrame } from './AuthFrame';

/** The way in for a copy without a database. */
export function TryOut() {
  const person = usePerson();
  const now = useNow();
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  if (person) return <Navigate to="/" replace />;

  const start = (examples: boolean) => {
    if (!name.trim()) {
      setMissing(true);
      return;
    }
    tryOut((id) => fillPhone(id, name.trim(), toDay(now), examples));
  };

  return (
    <AuthFrame title="Try SBM">
      <p className="mb-6 text-soft">
        Some pages are still being built. What you enter stays on this phone and will not move to the finished app.
      </p>
      <Field
        label="First name"
        autoComplete="given-name"
        maxLength={40}
        value={name}
        error={missing ? 'What should we call you?' : null}
        onChange={(e) => {
          setName(e.target.value);
          setMissing(false);
        }}
      />
      <div className="mt-auto flex flex-col gap-2 pt-4">
        <Button onClick={() => start(true)}>Start with 7 weeks of examples</Button>
        <Button look="quiet" onClick={() => start(false)}>
          Start from the beginning
        </Button>
      </div>
    </AuthFrame>
  );
}
