# Kharis Phase 2 — Next.js

Ported from the TanStack Start build to Next.js 15 (App Router) + Tailwind CSS v4.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Structure

- `app/` — App Router pages, `layout.tsx`, `not-found.tsx`, `error.tsx`
- `components/` — shared components; `components/pages/*` hold each page's client UI
- `lib/`, `data/`, `hooks/` — data and helpers
- `public/` — only files actually requested at a fixed path: the favicons,
  `documents/*.pdf` and `ui-boot.js`. Pictures do NOT belong here. They live
  on Cloudflare and are resolved by `lib/public-asset.ts`, which maps an
  `/assets/...` path through `lib/site-image-urls.json` to its
  `images.kharis.org` URL. Everything under `public/` ships as a static asset
  on every deploy, so a picture kept here is deployed to serve nothing.
- `app/globals.css` — Tailwind v4 theme, design tokens and custom utilities
