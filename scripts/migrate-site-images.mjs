/**
 * Dry run: node scripts/migrate-site-images.mjs
 * Upload:  node --env-file=.env.r2.local scripts/migrate-site-images.mjs --upload
 * Switch:  node --env-file=.env.r2.local scripts/migrate-site-images.mjs --apply
 * --apply verifies every public object before changing any source URLs.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const imageTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};
// The `videos` app entry has always scanned for these; nothing uploaded them
// until there were real R2 credentials to upload with.
const videoTypes = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
const mediaTypes = { ...imageTypes, ...videoTypes };
const sha = (data) => createHash("sha256").update(data).digest("hex");
/* Originals are staged in .media-staging/, which is ignored, and are not
 * committed at all.
 *
 * They used to be committed: first under each app's public/, which deploys
 * every file in it to Cloudflare as a static asset, and then under
 * apps/main/media-originals/ as "migration and rollback inputs". Both were
 * dropped once the pictures were checked against R2 and found byte for byte
 * identical - the bucket holds the full-resolution masters, so a second copy
 * in the repo rolls back to R2 from R2 while every clone pays for it.
 *
 * So: drop the files you are uploading into .media-staging/<app>/..., run
 * this, and let it write the images.kharis.org URLs into the source. There
 * is nothing to commit afterwards but the source changes.
 *
 * `localPrefix` is unrelated to any of that: it is the /images/ or /videos/
 * path a source file would have used before migration, which is what this
 * script rewrites. */
const apps = [
  {
    id: "main",
    publicDir: ".media-staging/main/images",
    /* shared/ too: hero-media.ts and life-activities.ts hold main's CDN
       URLs now, and a rewrite that skipped them would strand those. */
    sourceDirs: ["apps/main/src", "shared"],
    localPrefix: "/images/",
  },
  {
    id: "main",
    publicDir: ".media-staging/main/videos",
    sourceDirs: [],
    localPrefix: "/videos/",
  },
  {
    id: "kp2",
    publicDir: ".media-staging/kp2/assets",
    sourceDirs: [
      "apps/kp2/app",
      "apps/kp2/components",
      "apps/kp2/lib",
      "apps/kp2/data",
      "apps/kp2/public",
    ],
    localPrefix: "/assets/",
  },
];
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((e) => !e.name.startsWith(".") && e.name !== "_original-black-canvas")
      .map((entry) => {
        const path = resolve(directory, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
      }),
  );
  return files.flat().sort();
}
export async function inventory() {
  const result = [];
  for (const app of apps) {
    const directory = resolve(root, app.publicDir);
    const files = (await walk(directory)).filter((file) => mediaTypes[extname(file).toLowerCase()]);
    for (const file of files) {
      const data = await readFile(file);
      const hash = sha(data);
      const path = relative(directory, file).split("\\").join("/");
      const key = `site-images/${app.id}/${hash.slice(0, 16)}/${path}`;
      result.push({
        app: app.id,
        file,
        source: app.localPrefix + path,
        key,
        hash,
        bytes: data.length,
        contentType: mediaTypes[extname(file).toLowerCase()],
        url: `https://images.kharis.org/${key.split("/").map(encodeURIComponent).join("/")}`,
      });
    }
  }
  return result;
}
async function verifyPublicOnce(image) {
  const response = await fetch(image.url, {
    signal: AbortSignal.timeout(30000),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Public image unavailable (${response.status}): ${image.key}`);
  const contentType = response.headers.get("content-type")?.split(";")[0];
  if (contentType !== image.contentType) throw new Error(`Incorrect Content-Type: ${image.key}`);
  if (sha(Buffer.from(await response.arrayBuffer())) !== image.hash)
    throw new Error(`Public checksum mismatch: ${image.key}`);
}
// A plain Error here (from verifyPublicOnce, or the S3 SDK's own
// NotFound/404) is always a real, non-transient outcome - never worth
// retrying. Anything else - the request's own AbortSignal timeout, a
// TypeError from the network layer failing to even connect, or the AWS SDK's
// own AggregateError after exhausting its internal retries - is transient
// and gets retried the same way, here and against the R2 API itself.
function isTransientNetworkError(error) {
  return error.name === "TimeoutError" || error.code === "ETIMEDOUT" || error instanceof TypeError;
}
async function withNetworkRetry(key, fn) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === 2 || !isTransientNetworkError(error)) throw error;
      console.log(`Retrying after a network error (${attempt + 2}/3): ${key}`);
    }
  }
}
export async function verifyPublic(image) {
  return withNetworkRetry(image.key, () => verifyPublicOnce(image));
}
export async function uploadImages(images) {
  const endpoint = new URL(process.env.R2_ENDPOINT ?? "https://missing.invalid");
  if (
    endpoint.protocol !== "https:" ||
    !/^[a-f0-9]{32}\.eu\.r2\.cloudflarestorage\.com$/.test(endpoint.hostname) ||
    endpoint.pathname !== "/"
  ) {
    throw new Error(
      "R2_ENDPOINT must be the existing EU bucket's S3 endpoint, without a bucket path.",
    );
  }
  if (
    process.env.R2_BUCKET !== "kharis-images" ||
    process.env.R2_PUBLIC_URL !== "https://images.kharis.org"
  ) {
    throw new Error(
      "Expected R2_BUCKET=kharis-images and R2_PUBLIC_URL=https://images.kharis.org. Verify the intended church bucket first.",
    );
  }
  if (!process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY)
    throw new Error("Run the local R2 setup wizard first.");
  // The SDK is already installed by the Cloudflare adapter's @opennextjs/aws dependency.
  const { S3Client, HeadObjectCommand, PutObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    region: "auto",
    endpoint: endpoint.origin,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
    maxAttempts: 3,
  });
  let completed = 0;
  // Serial uploads make failures easy to resume and avoid bursts against the bucket.
  for (const image of images) {
    let exists = false;
    try {
      const existing = await withNetworkRetry(image.key, () =>
        client.send(new HeadObjectCommand({ Bucket: "kharis-images", Key: image.key })),
      );
      if (existing.ContentLength !== image.bytes || existing.Metadata?.sha256 !== image.hash)
        throw new Error(`Existing object differs: ${image.key}`);
      exists = true;
    } catch (error) {
      if (error.$metadata?.httpStatusCode !== 404 && error.name !== "NotFound") throw error;
    }
    if (!exists) {
      const body = await readFile(image.file);
      await withNetworkRetry(image.key, () =>
        client.send(
          new PutObjectCommand({
            Bucket: "kharis-images",
            Key: image.key,
            Body: body,
            ContentType: image.contentType,
            CacheControl: "public, max-age=31536000, immutable",
            Metadata: { sha256: image.hash },
            IfNoneMatch: "*",
          }),
        ),
      );
    }
    await verifyPublic(image);
    console.log(
      `${++completed}/${images.length} ${exists ? "Verified" : "Uploaded and verified"}: ${image.app}/${image.source}`,
    );
  }
  client.destroy();
}
export function replaceImageUrls(text, app, images) {
  const replacements = images
    .filter((image) => image.app === app)
    .sort((a, b) => b.source.length - a.source.length);
  let updated = text;
  for (const image of replacements) {
    const escaped = image.source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const path = app === "kp2" ? `(?:/kp2)?${escaped}` : escaped;
    // Match root-relative references, preserving existing external URLs and
    // longer filenames, but never a `siteImageUrls["/local/path"]` lookup key
    // - that bracket access is meant to keep resolving the local path, not be
    // rewritten into the very URL it looks up.
    const pattern = new RegExp(
      `(?<!siteImageUrls\\[)(^|[\\s\x22\x27\x60(=])${path}(?=$|[\\s\x22\x27\x60)?#])`,
      "gm",
    );
    updated = updated.replace(pattern, (_, prefix) => prefix + image.url);
  }
  return updated;
}
export function imageMapping(app, images, previous = {}) {
  const sourcesByUrl = new Map(
    images.filter((image) => image.app === app).map((image) => [image.url, image.source]),
  );
  const mapping = {
    ...previous,
    ...Object.fromEntries(
      images.filter((image) => image.app === app).map((image) => [image.source, image.url]),
    ),
  };
  function resolveAlias(source, visited = new Set()) {
    const value = previous[source];
    const target = value?.startsWith("/")
      ? app === "kp2"
        ? value.replace(/^\/kp2(?=\/)/, "")
        : value
      : sourcesByUrl.get(value);
    if (!target || target === source) return mapping[source];
    if (visited.has(source)) throw new Error(`Circular image alias: ${source}`);
    visited.add(source);
    const resolved = resolveAlias(target, visited);
    if (!resolved) throw new Error(`Image alias target missing: ${source} -> ${target}`);
    return resolved;
  }
  for (const source of Object.keys(previous)) mapping[source] = resolveAlias(source);
  return mapping;
}
export async function writeManifests(images) {
  for (const app of apps.filter((app) => app.sourceDirs.length)) {
    const output =
      app.id === "main"
        ? "apps/main/src/lib/site-image-urls.json"
        : "apps/kp2/lib/site-image-urls.json";
    const previous = JSON.parse(await readFile(resolve(root, output), "utf8"));
    const mapping = imageMapping(app.id, images, previous);
    await writeFile(resolve(root, output), JSON.stringify(mapping, null, 2) + "\n");
  }
}
async function applyUrls(images) {
  // Finish all remote verification before the first local file changes.
  // Public checks are read-only; small batches avoid a long serial verification pass.
  for (let index = 0; index < images.length; index += 4) {
    await Promise.all(images.slice(index, index + 4).map(verifyPublic));
  }
  let changed = 0;
  for (const app of apps) {
    if (!app.sourceDirs.length) continue;
    const manifest =
      app.id === "main"
        ? "apps/main/src/lib/site-image-urls.json"
        : "apps/kp2/lib/site-image-urls.json";
    const mapping = imageMapping(
      app.id,
      images,
      JSON.parse(await readFile(resolve(root, manifest), "utf8")),
    );
    // Saved paths can intentionally select a newer photograph than the local original.
    const replacements = Object.entries(mapping).map(([source, url]) => ({
      app: app.id,
      source,
      url,
    }));
    const files = new Set(
      (await Promise.all(app.sourceDirs.map((directory) => walk(resolve(root, directory))))).flat(),
    );
    for (const file of files) {
      if (
        / \d+\.[^.]+$/.test(file) ||
        /\.(test|spec)\./.test(file) ||
        !/\.(tsx?|css|jsx?|mjs|json)$/.test(file) ||
        file.endsWith("package.json") ||
        file.endsWith("site-image-urls.json")
      )
        continue;
      const original = await readFile(file, "utf8");
      const updated = replaceImageUrls(original, app.id, replacements);
      if (updated !== original) {
        await writeFile(file, updated);
        changed++;
      }
    }
  }
  await writeManifests(images);
  console.log(`Updated ${changed} source files. Original pictures remain available for rollback.`);
}
async function main() {
  const flags = new Set(process.argv.slice(2));
  if ([...flags].some((flag) => !["--upload", "--apply"].includes(flag)))
    throw new Error("Supported flags: --upload, --apply");
  const images = await inventory();
  console.log(
    `Inventory: ${images.length} pictures, ${(images.reduce((sum, image) => sum + image.bytes, 0) / 1024 / 1024).toFixed(1)} MiB, for the existing kharis-images bucket.`,
  );
  if (flags.has("--upload")) await uploadImages(images);
  if (flags.has("--apply")) await applyUrls(images);
  if (!flags.size) {
    for (const id of new Set(apps.map((app) => app.id)))
      console.log(`${id}: ${images.filter((image) => image.app === id).length} pictures`);
    console.log(
      "Dry run only. Use --upload to upload, then --apply after successful verification.",
    );
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
