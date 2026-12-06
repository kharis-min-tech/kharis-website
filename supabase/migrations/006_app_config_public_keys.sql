-- Let the websites read the Site Contents rows as `anon`.
--
-- Why this exists
-- ---------------
-- The API used to read app_config with the service role key, which bypasses
-- Row Level Security, so whatever policy app_config carries never mattered.
-- It does now: /v1/site/contents and /v1/site/documents run as `anon` like
-- everything else public, per the argument in 003.
--
-- Probing the live project with the publishable key, anon can see exactly
-- three keys today -- liveStream, live_stream and site_documents -- and no
-- site_contents_* row at all. That is consistent with two different worlds:
-- either no editor has pressed Save on Site contents yet (so the rows simply
-- do not exist), or the existing policy names the keys it allows and these
-- are not among them. From outside the database the two look identical: both
-- return nothing.
--
-- So this says what we mean rather than guessing. Policies are OR-ed, so if
-- app_config is already readable this adds nothing; if it is key-scoped, this
-- is the line that keeps Studio's media edits reaching the sites.
--
-- Safe to re-run.

alter table public.app_config enable row level security;

-- 011 dropped 'liveStream' from this list and deleted the row: nothing read
-- it. The list below is the current one, so a re-run cannot put it back.
drop policy if exists "app_config website keys are public" on public.app_config;
create policy "app_config website keys are public"
  on public.app_config
  for select
  to anon
  using (
    key in (
      'site_contents_kharis',
      'site_contents_kp2',
      'site_documents',
      'live_stream'
    )
  );

-- Grants are checked before RLS, so without this the policy never runs.
-- SELECT only: the studio writes these rows as a signed-in editor.
grant select on public.app_config to anon;

-- Confirming it worked
-- --------------------
-- As the anon role, the website keys are readable and nothing else is:
--
--   set local role anon;
--   select key from public.app_config order by key;
--   reset role;
--
-- Any key added to app_config later stays invisible to the websites until it
-- is named above, which is the intended default: this table is where loose
-- configuration accumulates, and not all of it should be public.
