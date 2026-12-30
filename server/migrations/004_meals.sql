-- What was eaten, added meal by meal. Water is counted for the whole day, in a row of its own.
create table public.meals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null check (day >= '2020-01-01'),
  -- A fixed set of names, so a day has an end to how many rows it can hold.
  meal text not null check (meal ~ '^(breakfast|lunch|dinner|water|extra-([1-9]|1[0-2]))$'),
  -- What the person calls a meal of their own.
  name text check (char_length(btrim(name)) between 1 and 40),
  protein numeric(3, 1) not null default 0 check (protein between 0 and 8),
  fiber numeric(3, 1) not null default 0 check (fiber between 0 and 8),
  starch numeric(3, 1) not null default 0 check (starch between 0 and 8),
  fun numeric(3, 1) not null default 0 check (fun between 0 and 8),
  milk numeric(3, 1) not null default 0 check (milk between 0 and 8),
  water numeric(4, 2) not null default 0 check (water between 0 and 8),
  updated_at timestamptz not null default now(),
  primary key (user_id, day, meal),
  -- Water has its own row, and that row has nothing else.
  check (case when meal = 'water' then protein + fiber + starch + fun + milk = 0 else water = 0 end)
);
create trigger touch before update on public.meals for each row execute function private.touch();

alter table public.meals enable row level security;
create policy "read own meals" on public.meals for select to person
  using (user_id = (select public.me()));
create policy "add own meals" on public.meals for insert to person
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);
create policy "change own meals" on public.meals for update to person
  using (user_id = (select public.me()))
  with check (user_id = (select public.me()) and day <= (now() at time zone 'utc')::date + 1);
grant select, insert, update on public.meals to person;

-- The answers of a check-in that follow the meals. Nothing here means none of them: an app from before
-- there were meals does not send it.
alter table public.checkins add column from_meals text[]
  check (from_meals <@ array['protein', 'fiber', 'starch', 'fun', 'milk', 'water']);
