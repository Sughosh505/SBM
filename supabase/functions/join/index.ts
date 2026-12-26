// Makes someone's account, profile and goals. It is the only way in: without the profile made here
// an account can store nothing, and the database has room for only a few of them.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};
const reply = (status: number, result: string) =>
  new Response(JSON.stringify({ result }), { status, headers });

/** What the database says when every place is taken. */
const FULL = 'SBM01';

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max ? value.trim() : null;

/** The day on the person's phone, kept within a day of ours. */
function firstDay(value: unknown): string {
  const now = Date.now();
  const allowed = [-1, 0, 1].map((n) => new Date(now + n * 86_400_000).toISOString().slice(0, 10));
  return typeof value === 'string' && allowed.includes(value) ? value : allowed[1];
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply(405, 'invalid');

  const body = await request.json().catch(() => null);
  const name = text(body?.name, 40);
  const email = text(body?.email, 254)?.toLowerCase();
  const password = body?.password;
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) return reply(400, 'invalid');
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    return reply(400, 'weak-password');
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (made.error || !made.data.user) {
    if (made.error?.code === 'email_exists') return reply(409, 'email-taken');
    if (made.error?.code === 'weak_password') return reply(400, 'weak-password');
    console.error('account not made', made.error?.code);
    return reply(500, 'error');
  }

  const id = made.data.user.id;
  const profile = await admin
    .from('profiles')
    .insert({ id, display_name: name, first_day: firstDay(body?.today) });
  const targets = profile.error ? null : await admin.from('targets').insert({ user_id: id });
  if (profile.error || targets?.error) {
    await admin.auth.admin.deleteUser(id);
    if (profile.error?.code === FULL) return reply(403, 'full');
    console.error('profile not made', (profile.error ?? targets?.error)?.code);
    return reply(500, 'error');
  }
  return reply(200, 'ok');
});
