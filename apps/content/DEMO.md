# Demo mode

The studio with no database behind it: no Supabase keys, no Kharis API, no
sign-in. For design reviews, screenshots, and showing someone how it works
without pointing a browser at live content.

```sh
NEXT_PUBLIC_STUDIO_DEMO=1 npm run dev -w @kharis/content
# http://localhost:3002
```

You land in as a super admin. Every page carries a yellow banner saying the
content is made up and nothing is saved.

## What you are looking at

**The pictures are real.** `app_config` is deliberately answered empty, so
every slot falls back to the photograph built into the site — the thumbnails
are the websites' own images, and the empty slots are the real empty slots.

**Events and messages are invented**, with fictional names. Real messages
hold personal data and never belong in a fixture.

**Everything else is empty**, so other sections show their designed empty
states rather than errors.

**Saving does nothing.** You get the success toast; nothing is written and no
network call is made at all.

## Why this is a branch and not on main

It bypasses authentication, so it stays off the trunk. It cannot be turned on
in a deployed build: `isDemo()` requires `NODE_ENV !== "production"`, and
NODE_ENV is replaced with a literal at build time, so a production build
compiles the check down to `return!1` no matter what the environment holds.
Verified by building with the flag deliberately set.

## Keeping it current

Rebase onto main whenever you need it, rather than merging main into it:

```sh
git fetch && git checkout demo && git rebase origin/main
```

It is a single commit touching five files, so conflicts should be rare and
small. The seams it uses are `studioRequest` in `lib/studio-api.ts` (answers
itself before looking for an API address or a token) and the session effect in
`components/studio/studio-frame.tsx` (stands in for Supabase).
