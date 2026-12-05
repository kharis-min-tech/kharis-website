-- Workspace-scoped Content Studio roles, plus three fixes to live policy.
--
-- Run in the Supabase SQL editor, AFTER 007_branch_workspace_backfill.sql.
-- Safe to re-run.
--
-- 007 is a prerequisite, not a suggestion. The policies below gate a website
-- admin's reach over branches, venues, services and branch media on
-- studio_can_edit_workspace(workspace), and before 007 that column was
-- 'general' on 19 of 22 branches. Applied on its own, this migration grants a
-- Kharis admin 2 branches and a KP2 admin 1, with the other 19 reachable by
-- neither -- it applies cleanly and quietly under-delivers.
--
-- Why this exists
-- ---------------
-- Until now a studio account was either a super admin (everything) or a branch
-- admin (named branches). There was no way to say "runs the Kharis website" or
-- "runs KP2": every table that carries a `workspace` column was gated on
-- is_super_admin(), and no policy in the project referenced `workspace` at all.
-- This adds that middle tier.
--
-- Roles after this migration
--   super_admin     every workspace, every branch, and studio accounts
--   workspace_admin the websites they are granted: site contents, events,
--                   announcements, and the branches belonging to that workspace
--   branch_admin    their named branches only: details, venues, services,
--                   media, events
--   none            signed in, nothing granted
--
-- Deliberately NOT granted to workspace_admin: contact_messages, visitors,
-- quiz_results and testimonies stay super-admin-only. The first three hold
-- personal data submitted through the public forms, and keeping them out of
-- this tier means no policy has to be exactly right about per-branch PII. If a
-- workspace admin should read their site's enquiries later, that is one added
-- `or studio_can_edit_workspace(workspace::text)` on contact_messages -- a decision,
-- not a redesign.
--
-- Cross-site events (workspace is null, `sites` naming more than one site) also
-- stay super-admin-only: editing one changes a site the account was not granted.
--
-- Three fixes folded in
-- ---------------------
-- 1. app_config was world-readable. Policies are OR-ed, and alongside the
--    key allowlist added in 006 there was a second policy, "config public
--    read", granted to `public` (which in Postgres means every role) with
--    using (true). That made 006's allowlist dead code and every app_config
--    row readable by anyone holding the publishable key -- which ships in the
--    public bundle of both websites. Dropped below.
-- 2. content_blogs and content_plans were writable by any signed-in account,
--    including role 'none', via "ALL to authenticated using (true)". They were
--    the last two policies left on that pattern. Now is_super_admin().
-- 3. The migrations in this directory had drifted from the live project: 002
--    and 005 declare `using (true)` policies that live policy replaced with
--    is_super_admin(), while claiming to be safe to re-run. Re-running either
--    would have reopened the hole. Both files now defer to this one, and the
--    stale policy names are dropped below so a stray re-run cannot resurrect
--    them.

-- ---------------------------------------------------------------------------
-- Who may edit which workspace
-- ---------------------------------------------------------------------------

create table if not exists public.studio_workspace_access (
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace text not null check (workspace in ('general', 'app', 'kharis', 'kp2')),
  created_at timestamptz not null default now(),
  primary key (user_id, workspace)
);

create index if not exists studio_workspace_access_user_idx
  on public.studio_workspace_access (user_id);

alter table public.studio_workspace_access enable row level security;

-- Mirrors can_edit_branch: STABLE SECURITY DEFINER with a pinned empty
-- search_path and fully qualified names, so the policy can read the access
-- table without recursing into that table's own RLS, and nothing can be
-- shadowed by a schema earlier on the caller's path.
create or replace function public.studio_can_edit_workspace(target text)
  returns boolean
  language sql
  stable security definer
  set search_path to ''
as $$
  select public.is_super_admin()
    or (public.studio_role() = 'workspace_admin'
        and target is not null
        and exists (select 1 from public.studio_workspace_access a
                    where a.user_id = auth.uid() and a.workspace = target));
$$;

drop policy if exists "read own workspace access" on public.studio_workspace_access;
create policy "read own workspace access"
  on public.studio_workspace_access
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- SELECT only. The Kharis API writes these rows with the secret key, which is
-- service_role and bypasses both grants and RLS, so `authenticated` never
-- needs a write grant here. Two independent barriers rather than one.
grant select on public.studio_workspace_access to authenticated;

-- Same reasoning applied to the two tables that already existed: RLS restricts
-- their writes to super admins, but the grant was open to every signed-in
-- account. Nothing writes them as `authenticated`.
revoke insert, update, delete on public.studio_users from authenticated;
revoke insert, update, delete on public.studio_branch_access from authenticated;

-- ---------------------------------------------------------------------------
-- Fix 1: app_config was readable by anyone
-- ---------------------------------------------------------------------------

drop policy if exists "config public read" on public.app_config;

-- Site contents are per-workspace, and the key says which workspace. A grant
-- of `kharis` reaches site_contents_kharis and nothing else.
drop policy if exists "super admin manages app_config" on public.app_config;
drop policy if exists "studio writes site contents" on public.app_config;
create policy "studio writes site contents"
  on public.app_config
  for all
  to authenticated
  using (
    public.is_super_admin()
    or (key = 'site_contents_kharis' and public.studio_can_edit_workspace('kharis'))
    or (key = 'site_contents_kp2' and public.studio_can_edit_workspace('kp2'))
  )
  with check (
    public.is_super_admin()
    or (key = 'site_contents_kharis' and public.studio_can_edit_workspace('kharis'))
    or (key = 'site_contents_kp2' and public.studio_can_edit_workspace('kp2'))
  );

-- ---------------------------------------------------------------------------
-- Fix 2: the last two `using (true)` policies
-- ---------------------------------------------------------------------------

drop policy if exists "Authenticated can manage blogs" on public.content_blogs;
create policy "super admin manages content_blogs"
  on public.content_blogs
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Authenticated can manage plans" on public.content_plans;
create policy "super admin manages content_plans"
  on public.content_plans
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Fix 3: stale names from 002 and 005, dropped so a re-run cannot restore them.
drop policy if exists "Authenticated can write daily entries" on public.daily_entries;

-- ---------------------------------------------------------------------------
-- Workspace reach: the websites a workspace admin runs
-- ---------------------------------------------------------------------------

-- Branches belong to a workspace, so a workspace grant reaches its branches.
-- 007 is what makes that true: before it, `workspace` was an override with
-- 'general' meaning "work it out from the name", which a policy cannot do.
drop policy if exists "edit own branch" on public.branches;
create policy "edit own branch"
  on public.branches
  for update
  to authenticated
  using (public.can_edit_branch(id::text) or public.studio_can_edit_workspace(workspace::text))
  with check (public.can_edit_branch(id::text) or public.studio_can_edit_workspace(workspace::text));

drop policy if exists "save own branch" on public.branches;
create policy "save own branch"
  on public.branches
  for insert
  to authenticated
  with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));

-- Events: the branch's admin, or the admin of the event's workspace. An event
-- with no workspace spans sites, so it stays with super admins.
drop policy if exists "branch events" on public.events;
create policy "branch events"
  on public.events
  for all
  to authenticated
  using (public.can_edit_branch(branch_id::text) or public.studio_can_edit_workspace(workspace::text))
  with check (public.can_edit_branch(branch_id::text) or public.studio_can_edit_workspace(workspace::text));

-- Announcements are per-workspace and have no branch.
drop policy if exists "super admin manages news" on public.news;
create policy "studio manages news"
  on public.news
  for all
  to authenticated
  using (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text))
  with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));

-- Mobile app content. These carry a workspace column, so the same grant works:
-- an `app` grant makes a mobile app content manager, which is the whole reason
-- `app` is grantable at all.
--
-- content_plans, daily_prayers, daily_content and reading_plans are NOT here.
-- The first has no workspace column to scope by, and the rest are legacy tables
-- the studio no longer reads. All four stay super-admin-only.
drop policy if exists "super admin manages daily_entries" on public.daily_entries;
create policy "studio manages daily_entries"
  on public.daily_entries
  for all
  to authenticated
  using (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text))
  with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));

drop policy if exists "super admin manages daily_messages" on public.daily_messages;
create policy "studio manages daily_messages"
  on public.daily_messages
  for all
  to authenticated
  using (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text))
  with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));

drop policy if exists "super admin manages featured_videos" on public.featured_videos;
create policy "studio manages featured_videos"
  on public.featured_videos
  for all
  to authenticated
  using (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text))
  with check (public.is_super_admin() or public.studio_can_edit_workspace(workspace::text));

-- Venues, services and media hang off a branch and carry no workspace column,
-- so they borrow the branch's.
drop policy if exists "branch venues" on public.venues;
create policy "branch venues"
  on public.venues
  for all
  to authenticated
  using (
    public.can_edit_branch(branch_id::text)
    or exists (select 1 from public.branches b
               where b.id = venues.branch_id
                 and public.studio_can_edit_workspace(b.workspace::text))
  )
  with check (
    public.can_edit_branch(branch_id::text)
    or exists (select 1 from public.branches b
               where b.id = venues.branch_id
                 and public.studio_can_edit_workspace(b.workspace::text))
  );

drop policy if exists "branch services" on public.services;
create policy "branch services"
  on public.services
  for all
  to authenticated
  using (
    public.can_edit_branch(branch_id::text)
    or exists (select 1 from public.branches b
               where b.id = services.branch_id
                 and public.studio_can_edit_workspace(b.workspace::text))
  )
  with check (
    public.can_edit_branch(branch_id::text)
    or exists (select 1 from public.branches b
               where b.id = services.branch_id
                 and public.studio_can_edit_workspace(b.workspace::text))
  );

drop policy if exists "branch media" on public.media;
create policy "branch media"
  on public.media
  for all
  to authenticated
  using (
    public.can_edit_branch(coalesce(branch_id::text, owner_id::text))
    or exists (select 1 from public.branches b
               where b.id::text = coalesce(media.branch_id::text, media.owner_id::text)
                 and public.studio_can_edit_workspace(b.workspace::text))
  )
  with check (
    public.can_edit_branch(coalesce(branch_id::text, owner_id::text))
    or exists (select 1 from public.branches b
               where b.id::text = coalesce(media.branch_id::text, media.owner_id::text)
                 and public.studio_can_edit_workspace(b.workspace::text))
  );

-- ---------------------------------------------------------------------------
-- Form submissions: super admins only
-- ---------------------------------------------------------------------------
--
-- contact_messages, visitors and quiz_results hold what the public typed into
-- a form: names, email addresses, phone numbers. Branch admins used to read
-- and delete their branch's rows; that reach is withdrawn, so the only people
-- who see personal data are the ones who run the whole project.
--
-- This also retires the weakest join in the project. The visitors policy
-- matched `branches.name = visitors.branch_name` -- a mutable display name
-- rather than a key -- so renaming a branch silently orphaned its visitor
-- records, and similar names could collide. The table has no branch_id to
-- join on instead. Removing the branch tier removes the need for the join.

-- testimonies also carries a workspace column, and is deliberately left alone:
-- the shared "General" workspace lists every testimony regardless of workspace,
-- so this one is a decision about shared content rather than a gap. It stays
-- super-admin-only.

drop policy if exists "read branch messages" on public.contact_messages;
drop policy if exists "update branch messages" on public.contact_messages;
drop policy if exists "delete branch messages" on public.contact_messages;
drop policy if exists "super admin manages contact_messages" on public.contact_messages;
create policy "super admin manages contact_messages"
  on public.contact_messages
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "branch visitors" on public.visitors;
drop policy if exists "super admin manages visitors" on public.visitors;
create policy "super admin manages visitors"
  on public.visitors
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "read branch quiz results" on public.quiz_results;
drop policy if exists "delete branch quiz results" on public.quiz_results;
drop policy if exists "quiz admin all" on public.quiz_results;
drop policy if exists "super admin manages quiz_results" on public.quiz_results;
create policy "super admin manages quiz_results"
  on public.quiz_results
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Leftover grants
-- ---------------------------------------------------------------------------
--
-- The project started from Supabase's default `grant all ... to anon,
-- authenticated` and was narrowed table by table afterwards, which left
-- TRUNCATE, REFERENCES and TRIGGER granted to anon on most tables. RLS does
-- not apply to TRUNCATE, and PostgREST cannot issue one, so this is hygiene
-- rather than an open door -- but there is no reason for a public role to hold
-- them.

-- A revoke on a table this role does not own raises, and the public schema can
-- hold tables owned by Supabase's own roles. Those are skipped rather than
-- failing the migration: this block is tidying, and nothing below depends on it.
do $$
declare t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    begin
      execute format('revoke truncate, references, trigger on public.%I from anon', t.tablename);
      execute format('revoke truncate, references, trigger on public.%I from authenticated', t.tablename);
    exception when insufficient_privilege or undefined_table then
      raise notice 'skipped %', t.tablename;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Confirming it worked
-- ---------------------------------------------------------------------------
--
-- Every check below runs inside a transaction that rolls back. Substitute a
-- real account's user_id. First confirm 007 ran -- this should be 0:
--
--   select count(*) from public.branches where workspace = 'general';
--
-- A workspace admin granted only 'kp2':
--
--   begin;
--   set local role authenticated;
--   set local request.jwt.claims = '{"sub":"<uuid>","role":"authenticated"}';
--   select public.studio_role();                       -- workspace_admin
--   select public.studio_can_edit_workspace('kp2');    -- true
--   select public.studio_can_edit_workspace('kharis'); -- false
--   update public.app_config set value = value where key = 'site_contents_kp2';
--   -- UPDATE 1
--   update public.app_config set value = value where key = 'site_contents_kharis';
--   -- UPDATE 0
--   select count(*) from public.contact_messages;      -- 0
--   rollback;
--
-- And that anon can no longer read config it was never meant to:
--
--   begin;
--   set local role anon;
--   select key from public.app_config order by key;    -- only the five website keys
--   rollback;
