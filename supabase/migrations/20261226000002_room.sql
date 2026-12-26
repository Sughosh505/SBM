-- SBM is for two people. Joining asks only for a name, an email and a password, so there is room for
-- only a few accounts: a stranger who finds the address cannot fill the database. Nobody ever sees
-- another person's days, full or not.
--
-- The owner changes the number in the SQL editor. With as many places as there are accounts, joining
-- is closed:
--   update private.room set places = 2;
create table private.room (
  only_one boolean primary key default true check (only_one),
  places integer not null check (places >= 0)
);
insert into private.room (places) values (6);

create function private.check_room() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- One at a time, so two people who join together cannot both take the last place.
  perform pg_advisory_xact_lock(727001);
  if (select count(*) from public.profiles) >= (select places from private.room) then
    raise exception 'SBM is full' using errcode = 'SBM01';
  end if;
  return new;
end $$;

create trigger room before insert on public.profiles for each row execute function private.check_room();

revoke all on all functions in schema private from public, anon, authenticated;
