-- A version stamp on every row the studio edits as a whole.
--
-- Content Studio fills an editor form from a row it listed, and saving writes
-- every field back. Nothing compares what is being overwritten against what
-- was read, so two people editing the same event, announcement, testimony,
-- visitor, daily entry or branch both save successfully and the second one's
-- form state wins outright. Neither is told. Site contents and content plans
-- already guard against this, by writing conditionally on a timestamp inside
-- the stored JSON; these tables are rows, so they need a column.
--
-- `updated_at` is that column. The studio sends back the value it read, the
-- API turns it into part of the filter on the UPDATE, and a save whose row has
-- moved on matches nothing and is refused rather than applied. The studio then
-- tells the editor what happened instead of quietly discarding someone's work.
--
-- The column is never writable from the studio: the API's column allowlist
-- leaves it out, and the trigger below sets it on the server either way.
--
-- Safe to re-run. Existing rows get now() as their first stamp, which is fine:
-- the value only ever has to match the one the editor just read.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.touch_updated_at() is
  'Stamps updated_at on write. Used for the studio''s compare-and-set saves.';

do $$
declare
  target text;
begin
  foreach target in array array[
    'events', 'news', 'testimonies', 'visitors', 'daily_entries', 'daily_messages', 'branches'
  ]
  loop
    execute format(
      'alter table public.%I add column if not exists updated_at timestamptz not null default now()',
      target
    );
    execute format('drop trigger if exists touch_updated_at on public.%I', target);
    execute format(
      'create trigger touch_updated_at before insert or update on public.%I
         for each row execute function public.touch_updated_at()',
      target
    );
  end loop;
end
$$;

-- Verification. Should list all seven tables, each with a column and a trigger.
select c.table_name, c.data_type, t.tgname
  from information_schema.columns c
  left join pg_trigger t
    on t.tgrelid = format('public.%I', c.table_name)::regclass
   and t.tgname = 'touch_updated_at'
 where c.table_schema = 'public'
   and c.column_name = 'updated_at'
   and c.table_name in (
     'events', 'news', 'testimonies', 'visitors', 'daily_entries', 'daily_messages', 'branches'
   )
 order by c.table_name;

-- Rollback:
--
--   do $$
--   declare target text;
--   begin
--     foreach target in array array[
--       'events', 'news', 'testimonies', 'visitors', 'daily_entries', 'daily_messages', 'branches'
--     ]
--     loop
--       execute format('drop trigger if exists touch_updated_at on public.%I', target);
--       execute format('alter table public.%I drop column if exists updated_at', target);
--     end loop;
--   end
--   $$;
--
-- Dropping the column breaks saving in a studio that expects it: the filter
-- would name a column that is not there. Roll the studio back first.
