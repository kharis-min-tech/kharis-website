-- Tag every branch with the website it belongs to.
--
-- Run in the Supabase SQL editor, before 008_studio_workspace_rbac.sql.
-- Safe to re-run.
--
-- Why this exists
-- ---------------
-- `branches.workspace` is a `workspace_id` enum, and it was never a tag. It was
-- a three-state override: 'kp2' meant definitely KP2, 'kharis' meant definitely
-- not, and 'general' -- the old default, and 19 of 22 rows -- meant undecided.
-- An undecided row was classified at render time by matching on its name, slug
-- and group, in three separate copies of the same heuristic:
--
--   apps/main/src/lib/contact-branches.ts  isKp2Branch     name, group
--   apps/kp2/lib/branches.ts               isKp2Location   name, slug, group
--   apps/content/lib/branch-family.ts      branchFamily    name, slug, group
--
-- They do not agree. main ignores the slug; kp2 ignores a "KP2 ..." name
-- prefix. A branch with slug kp2-x and a plain name would have shown on both
-- sites; one named "KP2 Manchester" with a plain slug would have shown on
-- neither. Nothing in the directory currently hits either case -- all three
-- agree on all 22 rows today, which is why this migration changes no site --
-- but the next branch somebody adds could.
--
-- 008 needs the column to mean something: it gates a website admin's reach over
-- branches, venues, services, branch media and events on
-- studio_can_edit_workspace(workspace), and a policy cannot match on a display
-- name. That is the same reason the old visitors policy, which joined on
-- branches.name, is being retired in 008.
--
-- This is not a new scheme. Content Studio already writes
-- `workspace: draft.family` on every branch save (apps/content/lib/branches-repo.ts),
-- so rows have been migrating off 'general' one save at a time, and the code
-- calls 'general' "the old default". This finishes it in one statement.
--
-- The predicate below is branchFamily's -- the union of the other two, and the
-- one the studio already writes. After this, every site's `workspace === 'kp2'`
-- and `=== 'kharis'` checks hit first and the name matching never runs. Leave
-- that fallback in place: it costs nothing and still catches a row that somehow
-- arrives undecided.

-- KP2: a "KP2 ..." name, a kp2- slug, or a Phase 2 group.
update public.branches
   set workspace = 'kp2'::public.workspace_id
 where workspace is distinct from 'kp2'::public.workspace_id
   and (
     name ~* '^kp2([^a-z0-9]|$)'
     or slug like 'kp2-%'
     or coalesce("group", '') ~* 'phase 2'
   );

-- Everything else belongs to the main Kharis network.
update public.branches
   set workspace = 'kharis'::public.workspace_id
 where workspace is distinct from 'kharis'::public.workspace_id
   and not (
     name ~* '^kp2([^a-z0-9]|$)'
     or slug like 'kp2-%'
     or coalesce("group", '') ~* 'phase 2'
   );

-- Expected afterwards: 6 kp2, 16 kharis, 0 general.
--
--   select workspace::text, count(*) from public.branches
--   group by workspace order by workspace;
--
-- The six KP2 branches are barking, birmingham, london, peterborough, romford
-- and southampton. If any other slug comes back as kp2, stop and look before
-- running 008.
--
-- Then confirm the public sites are unchanged -- both lists should look exactly
-- as they did before:
--
--   https://kharis-main.itadmin-a94.workers.dev/locations   16 Kharis branches, no KP2
--   the KP2 locations page                                   6 KP2 branches
--
-- To undo, set the rows back to 'general'. Nothing reads the column in a way
-- that would have changed meanwhile:
--
--   update public.branches set workspace = 'general'::public.workspace_id;
--
-- A note on new branches: Content Studio sends `workspace` explicitly on every
-- save, from the workspace it is open in, so a branch created there is tagged
-- correctly without relying on the column default.
