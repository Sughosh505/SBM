-- What was recorded as exercise on the watch, such as [{"kind": 56, "minutes": 32}]. The kinds are Health
-- Connect's own numbers. Nothing here means that the workouts of that day are not known.
alter table public.health_days
  add column workouts jsonb check (
    case when jsonb_typeof(workouts) = 'array' then
      jsonb_array_length(workouts) <= 20
      and pg_column_size(workouts) < 4096
      -- Every one of them is a kind and a length of time.
      and jsonb_array_length(workouts) = jsonb_array_length(jsonb_path_query_array(
        workouts, '$[*] ? (@.kind >= 0 && @.kind <= 999 && @.minutes >= 1 && @.minutes <= 1440)'))
    else workouts is null end
  ),
  drop constraint health_days_check,
  add constraint health_days_check check (steps is not null or sleep_minutes is not null or workouts is not null);
