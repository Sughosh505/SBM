import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { configured } from '@/data/client';
import { join, signIn, usePerson, type JoinResult } from '@/data/session';
import { toDay } from '@/domain/day';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { AuthFrame } from './AuthFrame';

type Name = 'name' | 'email' | 'password' | 'code';
type Problems = Partial<Record<Name | 'form', string>>;

const PROBLEM: Record<Exclude<JoinResult, 'ok'>, Problems> = {
  'wrong-code': { code: 'That is not the family code. Check it and try again.' },
  locked: { code: 'Too many wrong codes. Wait an hour and try again.' },
  'email-taken': { email: 'This email already has an account. Sign in instead.' },
  'weak-password': { password: 'Use at least 8 characters.' },
  invalid: { form: 'Check what you filled in and try again.' },
  offline: { form: 'There is no internet connection. Connect and try again.' },
  error: { form: 'Something went wrong on our side. Try again in a minute.' },
};

export function Join() {
  const person = usePerson();
  const [values, setValues] = useState<Record<Name, string>>({ name: '', email: '', password: '', code: '' });
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  if (person) return <Navigate to="/" replace />;

  const field = (name: Name) => ({
    value: values[name],
    error: problems[name],
    onChange: (e: { target: { value: string } }) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      setProblems((p) => ({ ...p, [name]: undefined }));
    },
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const missing: Problems = {};
    if (!values.name.trim()) missing.name = 'What should we call you?';
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) missing.email = 'Fill in a full email address.';
    if (values.password.length < 8) missing.password = 'Use at least 8 characters.';
    if (!values.code.trim()) missing.code = 'Fill in the family code you were given.';
    setProblems(missing);
    if (Object.keys(missing).length) return;

    setBusy(true);
    const result = await join({ ...values, today: toDay(new Date()) });
    if (result !== 'ok') setProblems(PROBLEM[result]);
    else if ((await signIn(values.email, values.password)) !== 'ok') {
      setProblems({ form: 'Your account is ready. Go back and sign in.' });
    }
    setBusy(false);
  };

  return (
    <AuthFrame title="Set up your account">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <Field label="First name" autoComplete="given-name" maxLength={40} {...field('name')} />
        <Field label="Email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" {...field('email')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" maxLength={72} {...field('password')} />
        <Field label="Family code" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={64} {...field('code')} />
        <p role="alert" className="min-h-[1lh] text-sm text-fault">
          {problems.form}
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <Button type="submit" busy={busy} disabled={!configured}>
            Create account
          </Button>
          <Link to="/sign-in" className="press grid min-h-14 place-content-center rounded-full text-base font-medium text-soft">
            I already have an account
          </Link>
        </div>
      </form>
    </AuthFrame>
  );
}
