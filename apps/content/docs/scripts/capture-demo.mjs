/**
 * Captures docs screenshots from a studio running in demo mode.
 *
 *   NEXT_PUBLIC_STUDIO_DEMO=1 npm run dev -w @kharis/content
 *   npm run screenshots:demo            every shot demo mode can render
 *   npm run screenshots:demo -- overview site-contents   only the named ones
 *
 * Why a second script. capture-screenshots.mjs drives a studio signed in
 * against the real Kharis API: it needs Microsoft Edge for the sign-in window,
 * a saved session, and it swaps every row for a fixture by intercepting the
 * API. Demo mode answers every read inside the app, before any network call,
 * so none of that machinery applies - there is nothing to sign in to and
 * nothing to intercept. What is left is small enough to say plainly.
 *
 * Two screens do need a session, and they get a made-up one. See NEEDS_SESSION.
 *
 * It uses Playwright's own Chromium (npx playwright-core install chromium),
 * not a channel, so it runs on a machine with no browser installed.
 *
 * The trade is data. Demo mode serves events, messages and the sign-in
 * screens, and deliberately leaves app_config empty so every picture slot
 * falls back to the photograph built into the website - which is exactly what
 * the site contents screens should show. Everything else comes back as an
 * empty list, so the lists that need rows (branches, users, testimonies,
 * daily content) are not in DEMO_SHOTS and still need the signed-in script.
 */
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { SHOTS } from "./capture-screenshots.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const STUDIO = (process.env.STUDIO_URL ?? "http://localhost:3002").replace(/\/+$/, "");
const OUT = resolve(root, "public/screenshots");
const VIEWPORT = { width: 1440, height: 900 };
const SCALE = 1.5;

/**
 * Two sets, because they need the studio started two different ways.
 *
 * Demo mode stands in for the session, so the studio is always signed in and
 * the sign-in screen can never be reached. Those screens need a plain dev
 * server instead, where nobody is signed in - they are all pre-auth, so they
 * need no API and no account either.
 *
 *   demo on  (NEXT_PUBLIC_STUDIO_DEMO=1):  DEMO_SHOTS
 *   demo off (an ordinary dev server):     SIGNED_OUT_SHOTS
 *
 * Start the plain server with placeholder public values, or the sign-in screen
 * renders a "Supabase is not configured" warning and a disabled button:
 *
 *   NEXT_PUBLIC_SUPABASE_URL=https://screenshots.invalid \
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_screenshots_placeholder \
 *   NEXT_PUBLIC_KHARIS_API_URL=https://api.screenshots.invalid \
 *   npm run dev -w @kharis/content
 *
 * Neither hostname resolves, which is the point: every call either goes
 * nowhere or is answered below.
 */
const DEMO_SHOTS = new Set([
  "overview",
  "workspace",
  "pick-workspace",
  "site-contents",
  "site-contents-page",
  "events",
  "event-editor",
  "messages",
  "grace",
]);

const SIGNED_OUT_SHOTS = new Set([
  "sign-in",
  "forgot-password",
  "set-password",
  "waiting-for-access",
]);

/**
 * Two screens only exist for somebody who is signed in, and neither can be
 * reached in demo mode - demo mode is always a super admin, and it answers
 * /v1/studio/me itself.
 *
 *   set-password       needs a session, or it renders the expired-link screen
 *   waiting-for-access needs a session AND a role of "none"
 *
 * So the session is made up here. It is never sent anywhere: the form is
 * photographed, not submitted, and the studio is pointed at hostnames that do
 * not resolve. Supabase reads the stored session straight back when it has not
 * expired, so no token has to be real.
 */
const DOC_EMAIL = "daniel.boateng@kharis.org";
const YEAR = 365 * 24 * 60 * 60;

function fakeSession() {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: "screenshot-placeholder",
    refresh_token: "screenshot-placeholder",
    token_type: "bearer",
    expires_in: YEAR,
    expires_at: now + YEAR,
    user: {
      id: "00000000-0000-4000-8000-0000000000aa",
      aud: "authenticated",
      role: "authenticated",
      email: DOC_EMAIL,
      app_metadata: {},
      user_metadata: {},
      created_at: new Date((now - YEAR) * 1000).toISOString(),
    },
  };
}

/**
 * Supabase stores its session under sb-<project ref>-auth-token, and the ref is
 * the first label of the project hostname. With the placeholder URL below that
 * is "screenshots". Override it if you point the studio somewhere else.
 */
const STORAGE_KEY = process.env.SUPABASE_STORAGE_KEY ?? "sb-screenshots-auth-token";

const NEEDS_SESSION = new Set(["set-password", "waiting-for-access"]);

function cors() {
  return {
    "access-control-allow-origin": STUDIO,
    "access-control-allow-headers": "authorization,content-type,apikey,x-client-info",
    "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "access-control-allow-credentials": "true",
  };
}

/**
 * Demo mode serves its own rows, so the selectors written against the signed-in
 * script's fixtures do not match. Only the differences live here.
 */
const DEMO_OVERRIDES = {
  events: { ready: "text=Carol Service" },
  "event-editor": {
    ready: "text=Carol Service",
    act: async (page) => {
      await page.getByText("Carol Service").click();
      await page.getByRole("button", { name: "Save event" }).waitFor();
    },
  },
  messages: {
    ready: "text=Ada Nwosu",
    act: async (page) => {
      await page.getByText("Ada Nwosu").click();
      await page.getByRole("link", { name: "Reply" }).waitFor();
    },
  },
  // Demo mode has no branches, so Grace's branch route dead-ends. Stop at the
  // panel, which is what the page is illustrating anyway.
  grace: {
    path: "/",
    ready: "text=Your workspaces",
    act: async (page) => {
      await page.getByRole("button", { name: "Ask Grace" }).click();
      await page.getByRole("button", { name: "Edit a branch" }).waitFor();
    },
  },
};

/* Next's dev overlay, the text caret, and demo mode's own banner. The banner
   is there so nobody browsing demo mode mistakes it for the live site; a
   screenshot in the docs is captioned as the studio, and every row behind it
   is invented either way, so it would only be furniture in the picture. */
const HIDE = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
  * { caret-color: transparent !important; }
`;

async function settle(page) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page
    .waitForFunction(
      () =>
        !document.querySelector(".animate-pulse") &&
        !document.body.innerText.includes("Loading studio") &&
        [...document.images].every((image) => image.complete),
      undefined,
      { timeout: 15000 },
    )
    .catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  /* Demo mode's banner says the content is made up and nothing is saved. It is
     there so nobody browsing demo mode mistakes it for the live site; in a
     screenshot captioned as the studio it would only be furniture, and the
     rows behind it are invented in the signed-in script too. It carries no
     attribute to select on, so it goes by its words. */
  await page.evaluate(() => {
    for (const node of document.querySelectorAll("p")) {
      if (node.textContent?.startsWith("Demo mode")) node.style.display = "none";
    }
  });
  await page.waitForTimeout(800);
}

async function main() {
  const only = new Set(process.argv.slice(2));
  const capturable = new Set([...DEMO_SHOTS, ...SIGNED_OUT_SHOTS]);
  const shots = SHOTS.filter(
    (shot) => capturable.has(shot.name) && (!only.size || only.has(shot.name)),
  ).map((shot) => ({ ...shot, ...(DEMO_OVERRIDES[shot.name] ?? {}) }));
  if (!shots.length) {
    throw new Error(
      `Nothing to capture. This script can shoot: ${[...capturable].sort().join(", ")}`,
    );
  }

  const health = await fetch(STUDIO).catch(() => null);
  if (!health?.ok)
    throw new Error(`No studio at ${STUDIO}. Start it with NEXT_PUBLIC_STUDIO_DEMO=1.`);

  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const failed = [];

  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: SCALE,
      colorScheme: theme,
    });
    await context.addInitScript(
      ({ mode, css }) => {
        try {
          localStorage.setItem("kharis-content-theme", mode);
        } catch {}
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = css;
          document.head.appendChild(style);
        });
      },
      { mode: theme, css: HIDE },
    );

    for (const shot of shots) {
      const file = `${shot.name}${theme === "dark" ? "-dark" : ""}.png`;
      const page = await context.newPage();
      try {
        if (NEEDS_SESSION.has(shot.name)) {
          const session = fakeSession();
          await page.addInitScript(
            ({ key, value }) => {
              try {
                localStorage.setItem(key, JSON.stringify(value));
              } catch {}
            },
            { key: STORAGE_KEY, value: session },
          );
          // Supabase checks a stored session against /auth/v1/user. The
          // placeholder host does not resolve, so the check fails and it
          // signs the made-up session straight back out again.
          await page.route("**/auth/v1/user*", (route) =>
            route.fulfill({ status: 200, headers: cors(), json: session.user }),
          );
        }
        // "No access" is the studio's answer to a role of "none". Nothing is
        // running behind the API here, so say so on its behalf.
        if (shot.name === "waiting-for-access") {
          await page.route("**/v1/studio/me", (route) => {
            // The studio sends an Authorization header, so some browsers send
            // a preflight first. Answer it, or the request never happens.
            if (route.request().method() === "OPTIONS") {
              return route.fulfill({ status: 204, headers: cors() });
            }
            return route.fulfill({
              status: 200,
              headers: cors(),
              json: {
                status: true,
                data: {
                  id: "u-none",
                  email: DOC_EMAIL,
                  role: "none",
                  branchIds: [],
                  workspaces: [],
                },
              },
            });
          });
        }
        await page.goto(`${STUDIO}${shot.path}`, { waitUntil: "domcontentloaded" });
        if (shot.ready) await page.locator(shot.ready).first().waitFor({ timeout: 20000 });
        if (shot.act) await shot.act(page);
        await settle(page);
        await page.screenshot({ path: resolve(OUT, file) });
        console.log(`  ok   ${file}`);
      } catch (error) {
        failed.push(`${file}: ${String(error).split("\n")[0]}`);
        console.log(`  FAIL ${file}`);
      }
      await page.close();
    }
    await context.close();
  }

  await browser.close();
  if (failed.length) {
    console.log(`\n${failed.length} failed:`);
    for (const line of failed) console.log(`  ${line}`);
    process.exitCode = 1;
  }
}

main();
