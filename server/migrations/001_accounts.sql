-- Who may use SBM. Only the server itself reads the tables in "private".

create schema if not exists private;
revoke all on schema private from public;

-- Everything a signed-in person does runs as this role, so row security decides what it reaches.
do $$ begin
  create role person nologin;
exception when duplicate_object then null;
end $$;
grant person to current_user;

create table private.accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 3 and 254),
  -- scrypt with a salt of its own, see server/accounts.ts.
  password text not null,
  created_at timestamptz not null default now()
);

-- A phone that is signed in. The key itself is only on that phone. Here is its fingerprint.
create table private.sessions (
  key text primary key,
  account uuid not null references private.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  used_at timestamptz not null default now()
);
create index sessions_account on private.sessions (account);

-- Wrong passwords, and every try to set up an account, so nobody can keep guessing.
create table private.tries (
  who text not null,
  at timestamptz not null default now()
);
create index tries_who on private.tries (who, at);

-- SBM is for two people. Setting up an account asks only for a name, an email and a password, so
-- there is room for only a few: a stranger who finds the address cannot fill the database. Nobody
-- ever sees another person's days, full or not.
--
-- The owner changes the number in the SQL editor. With as many places as there are accounts, nobody
-- else can join:
--   update private.settings set places = 2;
create table private.settings (
  only_one boolean primary key default true check (only_one),
  places integer not null default 6 check (places >= 0),
  -- This many tries in a quarter of an hour, then a pause.
  tries integer not null default 10 check (tries > 0)
);
insert into private.settings default values;
