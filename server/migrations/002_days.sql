-- What people enter. Each person reaches only their own rows.

revoke all on schema public from public;
grant usage on schema public to person;

-- Whose request this is. The server sets it for one transaction, after checking the key.
create function public.me() returns uuid
language sql stable set search_path = '' as $$
  select nullif(current_setting('sbm.person', true), '')::uuid
$$;
revoke all on function public.me() from public;
grant execute on function public.me() to person;

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- A person exists once the server has made their profile. Every other table hangs off it.
create table public.profiles (
  id uuid primary key references private.accounts (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  height_cm numeric(4, 1) check (height_cm between 100 and 230),
  start_weight_kg numeric(4, 1) check (start_weight_kg between 30 and 200),
  goal_weight_kg numeric(4, 1) check (goal_weight_kg between 30 and 200),
  first_day date not null check (first_day >= '2020-01-01'),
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
  day date not null check (day >= '2020-01-01'),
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
  day date not null check (day >= '2020-01-01'),
  steps integer check (steps between 0 and 200000),
  sleep_minutes smallint check (sleep_minutes between 0 and 1440),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  check (steps is not null or sleep_minutes is not null)
);

create table public.weights (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null check (day >= '2020-01-01'),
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

create policy "read own profile" on public.profiles for select to person
  using (id = (select public.me()));
create policy "change own profile" on public.profiles for update to person
  using (id = (select public.me())) with check (id = (select public.me()));

create policy "read own targets" on public.targets for select to person
  using (user_id = (select public.me()));
create policy "change own targets" on public.targets for update to person
  using (user_id = (select public.me())) with check (user_id = (select public.me()));

create policy "read own check-ins" on public.checkins for select to person
  using (user_id = (select public.me()));
create policy "add own check-ins" on public.checkins for insert to person
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own check-ins" on public.checkins for update to person
  using (user_id = (select public.me()))
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);

create policy "read own health days" on public.health_days for select to person
  using (user_id = (select public.me()));
create policy "add own health days" on public.health_days for insert to person
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own health days" on public.health_days for update to person
  using (user_id = (select public.me()))
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);

create policy "read own weights" on public.weights for select to person
  using (user_id = (select public.me()));
create policy "add own weights" on public.weights for insert to person
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own weights" on public.weights for update to person
  using (user_id = (select public.me()))
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);

-- Table rights. Profiles and targets are made while joining, so people can change theirs but not add
-- one, and the joining day cannot be moved. Nothing is ever deleted by a person.
grant select on public.profiles, public.targets, public.checkins, public.health_days, public.weights
  to person;
grant update (display_name, height_cm, start_weight_kg, goal_weight_kg, reminders, onboarded_at)
  on public.profiles to person;
grant update (sleep_minutes, steps, exercise_days, food_points, protein, fiber, starch, milk, fun, water)
  on public.targets to person;
grant insert, update on public.checkins, public.health_days, public.weights to person;

create function private.check_room() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- One at a time, so two people who join together cannot both take the last place.
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from public.profiles) >= (select places from private.settings) then
    raise exception 'SBM is full' using errcode = 'SBM01';
  end if;
  return new;
end $$;
create trigger room before insert on public.profiles for each row execute function private.check_room();

revoke all on all functions in schema private from public;
