import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { configured } from '@/data/client';
import { signIn, usePerson, type SignInResult } from '@/data/session';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { AuthFrame } from './AuthFrame';

const PROBLEM: Record<Exclude<SignInResult, 'ok'>, string> = {
  wrong: 'That email and password do not match. Check both and try again.',
  offline: 'There is no internet connection. Connect and try again.',
  busy: 'Too many tries. Wait a few minutes and try again.',
  error: 'Something went wrong on our side. Try again in a minute.',
};

export function SignIn() {
  const person = usePerson();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (person) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setProblem('Fill in your email and password.');
      return;
    }
    setBusy(true);
    setProblem(null);
    const result = await signIn(email, password);
    setBusy(false);
    if (result !== 'ok') setProblem(PROBLEM[result]);
  };

  return (
    <AuthFrame title="Welcome back">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <Field label="Email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <p role="alert" className="min-h-[2lh] text-sm text-fault">
          {configured ? problem : 'This copy of SBM is not connected to its database yet.'}
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <Button type="submit" busy={busy} disabled={!configured}>
            Sign in
          </Button>
          <Link to="/join" className="press grid min-h-14 place-content-center rounded-full text-base font-medium text-soft">
            I have a family code
          </Link>
        </div>
      </form>
    </AuthFrame>
  );
}
