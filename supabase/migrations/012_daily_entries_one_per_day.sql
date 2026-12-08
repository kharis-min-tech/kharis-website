-- One daily reading, and one daily prayer, per day.
--
-- daily_entries has never had a constraint saying so. The studio writes one
-- entry per day by convention and nothing more: saveDaily inserts whenever the
-- row has no id, so adding a second reading for a date it already has is a
-- plain insert that succeeds. daily_messages already has the matching rule
-- (content-repo.ts upserts it with onConflict: "date"); this table was missed.
--
-- The app asks for the entry on a date and takes one. Which one it takes when
-- there are two is not defined anywhere, so a duplicate is not a cosmetic
-- problem: it makes the day's reading arbitrary.
--
-- `kind` is part of the key because a reading and a prayer are both entries and
-- both belong on the same day. `workspace` is in it because the column exists
-- and defaults to 'app'; today every row is 'app', and this keeps that from
-- becoming an assumption.
--
-- Undated rows are left alone. A null date never conflicts in a Postgres unique
-- index, which is the behaviour we want: an entry with no date is a draft that
-- the app never shows, and there can be as many of those as you like.
--
-- BEFORE RUNNING THIS, find the duplicates. Creating the index fails, and
-- changes nothing, if any exist:
--
--   select workspace, kind, date, count(*) as copies
--     from public.daily_entries
--    where date is not null
--    group by workspace, kind, date
--   having count(*) > 1
--    order by date;
--
-- Nothing returned means run the rest of this file as it stands.
--
-- If rows come back, look at them before deleting anything. They may be a
-- real entry and an abandoned one, and only you can tell which is which:
--
--   select id, workspace, kind, date, title, reference, created_at
--     from public.daily_entries
--    where (workspace, kind, date) in (
--      select workspace, kind, date
--        from public.daily_entries
--       where date is not null
--       group by workspace, kind, date
--      having count(*) > 1
--    )
--    order by date, created_at;
--
-- To keep the newest of each day and delete the rest, which is the usual
-- answer when the older one was a mistake, run this. It deletes rows: read the
-- list above first.
--
--   delete from public.daily_entries e
--    where e.date is not null
--      and exists (
--        select 1 from public.daily_entries newer
--         where newer.workspace = e.workspace
--           and newer.kind = e.kind
--           and newer.date = e.date
--           and (newer.created_at, newer.id) > (e.created_at, e.id)
--      );

create unique index if not exists daily_entries_one_per_day
  on public.daily_entries (workspace, kind, date)
  where date is not null;

-- Verification. Should return the index definition, and no rows for the
-- duplicate check underneath it.
select indexdef
  from pg_indexes
 where schemaname = 'public'
   and indexname = 'daily_entries_one_per_day';

select workspace, kind, date, count(*) as copies
  from public.daily_entries
 where date is not null
 group by workspace, kind, date
having count(*) > 1;

-- Rollback:
--
--   drop index if exists public.daily_entries_one_per_day;
--
-- Dropping it loses the guarantee but breaks nothing: the studio treats a
-- clash as something to report rather than something to rely on, so it
-- carries on working either way.
