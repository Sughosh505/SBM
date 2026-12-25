-- SBM tables. Each person reaches only their own rows, and only after joining.

-- Nothing in public is reachable unless a later line says so.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- A person exists once the join function has made their profile. Every other table hangs off it,
-- so an account made any other way can store nothing.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  height_cm numeric(4, 1) check (height_cm between 100 and 230),
  start_weight_kg numeric(4, 1) check (start_weight_kg between 30 and 200),
  goal_weight_kg numeric(4, 1) check (goal_weight_kg between 30 and 200),
  first_day date not null,
  reminders jsonb not null default '{}'
    check (jsonb_typeof(reminders) = 'object' and pg_column_size(reminders) < 4096),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.targets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  sleep_minutes smallint not null default 480 check (sleep_minutes between 240 and 720),
  steps integer not null default 12000 check (steps between 1000 and 40000),
  exercise_days smallint not null default 4 check (exercise_days between 1 and 7),
  food_points smallint not null default 62 check (food_points between 10 and 100),
  protein numeric(3, 1) not null default 3.5 check (protein between 0.5 and 8),
  fiber numeric(3, 1) not null default 3 check (fiber between 0.5 and 8),
  starch numeric(3, 1) not null default 3.5 check (starch between 0.5 and 8),
  milk numeric(3, 1) not null default 1 check (milk between 0 and 8),
  fun numeric(3, 1) not null default 1 check (fun between 0 and 8),
  water numeric(4, 2) not null default 2 check (water between 0.5 and 6),
  updated_at timestamptz not null default now()
);

create table public.checkins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  sleep_minutes smallint not null check (sleep_minutes between 0 and 1440),
  steps integer not null check (steps between 0 and 200000),
  sleep_source text not null check (sleep_source in ('watch', 'typed')),
  steps_source text not null check (steps_source in ('watch', 'typed')),
  exercise text not null check (exercise in ('done', 'rest', 'missed')),
  exercise_type text check (exercise_type in ('strength', 'cardio', 'both')),
  intensity text check (intensity in ('light', 'moderate', 'hard')),
  hunger text not null check (hunger in ('none', 'short', 'medium', 'long')),
  protein numeric(3, 1) not null check (protein between 0 and 8),
  fiber numeric(3, 1) not null check (fiber between 0 and 8),
  starch numeric(3, 1) not null check (starch between 0 and 8),
  fun numeric(3, 1) not null check (fun between 0 and 8),
  milk numeric(3, 1) not null check (milk between 0 and 8),
  water numeric(4, 2) not null check (water between 0 and 6),
  -- The goals in force that day, so changing a goal never rewrites the past.
  targets jsonb not null check (
    jsonb_typeof(targets) = 'object'
    and targets ?& array['sleepMinutes', 'steps', 'exerciseDays', 'foodPoints', 'protein', 'fiber', 'starch', 'milk', 'fun', 'water']
    and pg_column_size(targets) < 2048
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  -- Kind and effort belong to a "yes" and to nothing else.
  check ((exercise = 'done') = (exercise_type is not null) and (exercise = 'done') = (intensity is not null))
);

create table public.health_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  steps integer check (steps between 0 and 200000),
  sleep_minutes smallint check (sleep_minutes between 0 and 1440),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  check (steps is not null or sleep_minutes is not null)
);

create table public.weights (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  kg numeric(4, 1) not null check (kg between 30 and 200),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create trigger touch before update on public.profiles for each row execute function private.touch();
create trigger touch before update on public.targets for each row execute function private.touch();
create trigger touch before update on public.checkins for each row execute function private.touch();
create trigger touch before update on public.health_days for each row execute function private.touch();
create trigger touch before update on public.weights for each row execute function private.touch();

-- Row level security: own rows only. "Tomorrow" in UTC is the latest day any phone can be on.
alter table public.profiles enable row level security;
alter table public.targets enable row level security;
alter table public.checkins enable row level security;
alter table public.health_days enable row level security;
alter table public.weights enable row level security;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "change own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own targets" on public.targets for select to authenticated
  using (user_id = (select auth.uid()));
create policy "change own targets" on public.targets for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read own check-ins" on public.checkins for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own check-ins" on public.checkins for insert to authenticated
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own check-ins" on public.checkins for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);

create policy "read own health days" on public.health_days for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own health days" on public.health_days for insert to authenticated
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own health days" on public.health_days for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);

create policy "read own weights" on public.weights for select to authenticated
  using (user_id = (select auth.uid()));
create policy "add own weights" on public.weights for insert to authenticated
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own weights" on public.weights for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and day <= (now() at time zone 'utc')::date + 1);

-- Table rights. Nobody signed out gets any. Profiles and targets are made by the join function, so
-- people can change theirs but not add one, and the joining day cannot be moved.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.targets, public.checkins, public.health_days, public.weights
  to authenticated;
grant update (display_name, height_cm, start_weight_kg, goal_weight_kg, reminders, onboarded_at)
  on public.profiles to authenticated;
grant update (sleep_minutes, steps, exercise_days, food_points, protein, fiber, starch, milk, fun, water)
  on public.targets to authenticated;
grant insert, update on public.checkins, public.health_days, public.weights to authenticated;
grant all on public.profiles, public.targets, public.checkins, public.health_days, public.weights
  to service_role;
