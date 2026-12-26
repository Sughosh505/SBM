-- A check-in can hold up to 8 litres of water, as in the questions the owner chose.
alter table public.checkins drop constraint checkins_water_check;
alter table public.checkins add constraint checkins_water_check check (water between 0 and 8);
