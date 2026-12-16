# Website images

Upload new or replacement website pictures to the existing Cloudflare R2 `kharis-images` bucket and reference their `https://images.kharis.org/` URLs in application code. Use descriptive filenames and the existing content-hashed object key convention. Verify the public image before switching the source URL, and update the corresponding `site-image-urls.json` mapping.

For uploads, read `docs/performance/picture-migration.md` and use the existing upload helpers in `scripts/migrate-site-images.mjs`. Keep credentials in ignored environment files. Published photo references must use Cloudflare URLs.

## Where originals live

**On R2, and nowhere in this repo.** Stage the files you are uploading in `.media-staging/<app>/...`, which is ignored, run `scripts/migrate-site-images.mjs`, and commit only the source changes it writes.

The Content Studio documentation captures are the same rule through their own script, because they are generated rather than staged by hand: `npm run screenshots -w @kharis/content` writes them into the ignored `apps/content/docs/public/screenshots/`, and `npm run screenshots:upload -w @kharis/content` puts them on the bucket and records the URLs in `apps/content/docs/.vitepress/screenshot-urls.json`, which is what `Screenshot.vue` reads. Commit the mapping, never the captures.

There used to be two committed copies. Each app's `public/` held one, which is deployed to Cloudflare as a static asset on every deploy — 160MB of a 164MB `public/` on main, serving nothing once the published reference was an `images.kharis.org` URL. The main app's then moved to `apps/main/media-originals/` as "migration and rollback inputs", which was better but still wrong: checked against the bucket, the files were byte for byte identical to what R2 already served, so the archive rolled back to R2 from R2 while every clone paid 150MB for it.

Only files actually requested at a fixed path belong in `public/` — favicons, `ui-boot.js`, and `/documents/...` if one is ever served locally again. Pictures and PDFs are not among them: policy PDFs come from Content Studio, and pictures resolve through `site-image-urls.json` (`apps/kp2/lib/public-asset.ts` on KP2).

Note for whoever picks this up: deleting these directories shrinks the working tree, not a clone. The blobs are still in history, so `git clone` still fetches ~257MB. Reclaiming that needs a `git filter-repo` pass, which rewrites every commit SHA and so has to be scheduled with everyone holding a clone — it is deliberately not part of the change that removed the files.

## Resizing

Image transforms are enabled on the `images.kharis.org` zone. Use `apps/main/src/lib/image-cdn.ts` (`cdnImage`, `cdnSrcSet`) wherever a picture is drawn with a plain `<img>` rather than `next/image` — it asks Cloudflare for the size actually drawn, and `format=auto` returns AVIF or WebP. It passes through any URL not on that host untouched.

This matters more for memory than for bytes: a browser decodes to uncompressed RGBA regardless of display size, so a 2000x1333 photograph costs 10.2MB of bitmap even inside a 76px thumbnail. See `docs/performance/media-quality.md`.
