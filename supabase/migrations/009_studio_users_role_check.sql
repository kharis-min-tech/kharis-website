-- Let studio_users hold the role 008 introduced.
--
-- 008 added the workspace_admin role: the access table, the RLS helper, the
-- API, the Users screen and the docs. It missed the one thing that decides
-- whether the role can be stored at all.
--
-- studio_users was created in the dashboard rather than in a migration, so its
-- role check constraint was never in this folder and never widened. It still
-- allows only the three roles the table was born with, which means inviting a
-- website admin fails with
--
--   new row for relation "studio_users" violates check constraint
--   "studio_users_role_check"
--
-- Nothing is granted or revoked here; the constraint is the only thing wrong.
-- The roles themselves must match STUDIO_ROLES in the API and the studio.

alter table public.studio_users
  drop constraint if exists studio_users_role_check;

alter table public.studio_users
  add constraint studio_users_role_check
  check (role in ('none', 'branch_admin', 'workspace_admin', 'super_admin'));

-- Verification. Should list all four roles.
select pg_get_constraintdef(c.oid) as role_check
  from pg_constraint c
 where c.conrelid = 'public.studio_users'::regclass
   and c.conname = 'studio_users_role_check';

-- Rollback (gives up the workspace_admin role, so only if 008 is being undone):
--
-- alter table public.studio_users drop constraint if exists studio_users_role_check;
-- alter table public.studio_users add constraint studio_users_role_check
--   check (role in ('none', 'branch_admin', 'super_admin'));
