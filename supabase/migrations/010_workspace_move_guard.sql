-- Stop the database allowing what the studio does not offer.
--
-- Both gaps were found by signing in as each persona and comparing what the
-- studio shows against what RLS actually permits.
--
-- 1. Creating a branch. 008 let a website admin insert one on their own
--    website, but the studio's "New branch" button has always been super
--    admin only. A new branch pulls in a public URL, a pastor, venues and
--    services, so it stays a deliberate act. Website admins keep editing the
--    branches they already run.
--
-- 2. Moving a branch, or an event, to the other website. RLS checks the new
--    row against `can_edit_branch(id) or studio_can_edit_workspace(workspace)`
--    and for a branch admin the first half stays true whatever `workspace` is
--    set to. So a branch admin could put their branch - or its events - on
--    the KP2 site from the browser console. The studio hides the control and
--    nothing else stopped it.
--
--    WITH CHECK only sees the new row, never the old one, so a policy cannot
--    say "and don't change this column". That needs a trigger.
--
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1: only a super admin creates a branch
-- ---------------------------------------------------------------------------

drop policy if exists "save own branch" on public.branches;
create policy "save own branch"
  on public.branches
  for insert
  to authenticated
  with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- 2: only an admin of the destination may move a row there
-- ---------------------------------------------------------------------------

-- Not SECURITY DEFINER: it must see who is really calling. current_user is
-- 'authenticated' only for the studio browser, so the service role, a
-- migration and a backfill are all left alone - 007 could not have run
-- otherwise. studio_can_edit_workspace is definer, so it still reads the
-- access table from here, and it is true for every super admin.
create or replace function public.guard_branch_workspace()
  returns trigger
  language plpgsql
  set search_path to ''
as $$
begin
  if current_user = 'authenticated'
     and new.workspace is distinct from old.workspace
     and not public.studio_can_edit_workspace(new.workspace::text)
  then
    raise exception 'Only a super admin can move a branch to another website'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

drop trigger if exists branches_workspace_guard on public.branches;
create trigger branches_workspace_guard
  before update of workspace on public.branches
  for each row
  execute function public.guard_branch_workspace();

-- Events carry both: `workspace` for the one site they belong to, and `sites`
-- naming every site they appear on. Either one moves an event between
-- websites, so both are guarded.
create or replace function public.guard_event_scope()
  returns trigger
  language plpgsql
  set search_path to ''
as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;

  if new.workspace is distinct from old.workspace
     and not public.studio_can_edit_workspace(new.workspace::text)
  then
    raise exception 'Only an admin of that website can move an event to it'
      using errcode = 'insufficient_privilege';
  end if;

  if new.sites is distinct from old.sites
     and exists (
       -- sites may be text[] or an array of the workspace_id enum; the cast
       -- makes this read the same either way.
       select 1
         from unnest(coalesce(new.sites::text[], array[]::text[])) as site
        where not public.studio_can_edit_workspace(site)
     )
  then
    raise exception 'Only an admin of a website can list an event on it'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

drop trigger if exists events_scope_guard on public.events;
create trigger events_scope_guard
  before update of workspace, sites on public.events
  for each row
  execute function public.guard_event_scope();

-- Verification. Both triggers present, and branch creation super-admin only.
select
  (select count(*) from pg_trigger
    where tgname in ('branches_workspace_guard', 'events_scope_guard')
      and not tgisinternal) as guards_installed,
  (select pg_get_expr(p.polwithcheck, p.polrelid)
     from pg_policy p
    where p.polrelid = 'public.branches'::regclass
      and p.polname = 'save own branch') as branch_insert_check;

-- Rollback:
--
-- drop trigger if exists branches_workspace_guard on public.branches;
-- drop trigger if exists events_scope_guard on public.events;
-- drop function if exists public.guard_branch_workspace();
-- drop function if exists public.guard_event_scope();
-- drop policy if exists "save own branch" on public.branches;
-- create policy "save own branch" on public.branches for insert to authenticated
--   with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));
