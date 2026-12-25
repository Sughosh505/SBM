-- Joining needs the family code. Only its hash is stored, and wrong tries are limited.

create extension if not exists pgcrypto with schema extensions;

create table private.family_code (
  only_one boolean primary key default true check (only_one),
  hash text not null
);
create table private.wrong_codes (at timestamptz not null default now());

-- "abcd 1234", "ABCD-1234" and "abcd1234" are the same code.
create function private.clean_code(code text) returns text
language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(code, ''), '[^a-zA-Z0-9]', '', 'g'));
$$;

-- Run by the owner in the SQL editor to set or change the code.
create function private.set_family_code(code text) returns void
language plpgsql set search_path = '' as $$
begin
  if char_length(private.clean_code(code)) < 8 then
    raise exception 'The family code needs at least 8 letters or digits';
  end if;
  insert into private.family_code (hash)
  values (extensions.crypt(private.clean_code(code), extensions.gen_salt('bf', 10)))
  on conflict (only_one) do update set hash = excluded.hash;
end $$;

-- Answers ok, wrong, locked or unset. Ten wrong tries in an hour lock joining for everyone.
create function public.check_family_code(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  stored text;
begin
  -- One try at a time, so guesses sent together cannot slip past the limit.
  perform pg_advisory_xact_lock(727001);
  delete from private.wrong_codes where at < now() - interval '1 hour';
  if (select count(*) from private.wrong_codes) >= 10 then
    return 'locked';
  end if;
  select hash into stored from private.family_code;
  if stored is null then
    return 'unset';
  end if;
  if extensions.crypt(private.clean_code(code), stored) = stored then
    return 'ok';
  end if;
  insert into private.wrong_codes default values;
  return 'wrong';
end $$;

revoke all on function public.check_family_code(text) from public, anon, authenticated;
grant execute on function public.check_family_code(text) to service_role;
revoke all on all functions in schema private from public, anon, authenticated;
