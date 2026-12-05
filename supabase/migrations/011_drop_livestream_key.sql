-- Retire the older of the two live stream rows.
--
-- app_config holds both `live_stream` and `liveStream`, 44 bytes each. The
-- studio reads and writes `live_stream` only (LIVE_KEY in content-repo.ts);
-- the camelCase one is left over from an earlier shape, which is also why
-- getLiveSettings still falls back from `is_live` to `isLive`. Nothing in
-- either website, the API or the studio names `liveStream`.
--
-- 006 listed both in the allowlist that makes a key readable with the
-- publishable key, so the dead row is world-readable for no reason. That file
-- is patched too, so a re-run cannot put it back.
--
-- BEFORE RUNNING THIS, check nothing else is reading the old row - a mobile
-- app talking to Supabase directly would not show up in either repository:
--
--   select key, value from public.app_config
--    where key in ('live_stream', 'liveStream');
--
-- If `liveStream` holds anything `live_stream` does not, stop and move it
-- across first.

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

delete from public.app_config where key = 'liveStream';

-- Verification. Should list the four allowlisted keys and no 'liveStream'.
select key from public.app_config order by key;

-- Rollback:
--
-- Re-add 'liveStream' to the policy above. The row itself held a copy of the
-- live stream settings; recreate it from live_stream if anything wants it:
--
--   insert into public.app_config (key, value)
--   select 'liveStream', value from public.app_config where key = 'live_stream';
