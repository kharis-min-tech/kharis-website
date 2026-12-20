/**
 * Captures every docs screenshot from a running Content Studio, in light and dark.
 *
 *   npm run screenshots                 all shots
 *   npm run screenshots -- events users only the named shots
 *   npm run screenshots -- --offline    no Edge, no account, no API
 *
 * --offline makes up the session instead of asking you to sign in, and answers
 * every studio call from fixtures.mjs, using Playwright's own Chromium rather
 * than a browser channel. It can shoot every screen: branches, the branch
 * editor and department videos read invented records like everything else.
 *
 * Needs the studio dev server (STUDIO_URL, default http://localhost:3002) and the Kharis
 * API it points at. The first run opens Microsoft Edge so you can sign in once; the
 * session is kept in .auth/studio.json, which is git-ignored. Visitors, messages,
 * subscribers, accounts and other personal data are replaced with demo rows from
 * fixtures.mjs before anything is drawn, and the signed-in email becomes DEMO_EMAIL.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import {
  DEMO_BRANCHES,
  DEMO_BRANCH_OPTIONS,
  DEMO_EMAIL,
  buildFixtures,
  matches,
} from "./fixtures.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const STUDIO = (process.env.STUDIO_URL ?? "http://localhost:3002").replace(/\/+$/, "");
const AUTH_FILE = resolve(root, ".auth/studio.json");
const OUT = resolve(root, "public/screenshots");
const VIEWPORT = { width: 1440, height: 900 };
const SCALE = 1.5;
const OFFLINE = process.argv.includes("--offline");
/** Served from the real API, not from fixtures.mjs, so offline cannot draw them. */
/**
 * A session that was never issued. Offline mode photographs forms rather than
 * submitting them, and every call the studio makes is answered below, so no
 * token has to be real. Supabase reads a stored session straight back when it
 * has not expired.
 */
function offlineState() {
  const now = Math.floor(Date.now() / 1000);
  const year = 365 * 24 * 60 * 60;
  const session = {
    access_token: "screenshot-placeholder",
    refresh_token: "screenshot-placeholder",
    token_type: "bearer",
    expires_in: year,
    expires_at: now + year,
    user: {
      id: "00000000-0000-4000-8000-0000000000aa",
      aud: "authenticated",
      role: "authenticated",
      email: DEMO_EMAIL,
      app_metadata: {},
      user_metadata: {},
      created_at: new Date((now - year) * 1000).toISOString(),
    },
  };
  const ref = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://screenshots.invalid")
    .replace(/^https?:\/\//, "")
    .split(".")[0];
  return {
    session,
    state: {
      cookies: [],
      origins: [
        {
          origin: STUDIO,
          localStorage: [{ name: `sb-${ref}-auth-token`, value: JSON.stringify(session) }],
        },
      ],
    },
  };
}

async function apiBase() {
  if (process.env.KHARIS_API_URL) return process.env.KHARIS_API_URL.replace(/\/+$/, "");
  const env = await readFile(resolve(root, "../.env.local"), "utf8").catch(() => "");
  const match = env.match(/^NEXT_PUBLIC_KHARIS_API_URL=(.+)$/m);
  return (match?.[1]?.trim().replace(/^["']|["']$/g, "") || "http://localhost:4000").replace(
    /\/+$/,
    "",
  );
}

/** Each shot is captured twice: name.png (light) and name-dark.png. */
export const SHOTS = [
  { name: "sign-in", path: "/", signedIn: false, ready: "form button[type=submit]" },
  { name: "set-password", path: "/set-password", ready: "text=Save password" },
  {
    name: "forgot-password",
    path: "/reset",
    signedIn: false,
    ready: "text=Email me a reset link",
  },
  { name: "waiting-for-access", path: "/", me: { role: "none" }, ready: "text=Check again" },
  { name: "overview", path: "/", ready: "h1:has-text('Good')" },
  { name: "workspace", path: "/workspace/general", ready: "text=Department Videos" },
  {
    name: "site-contents",
    path: "/site-contents?workspace=kharis",
    ready: "#site-contents-search",
  },
  {
    name: "site-contents-page",
    path: "/site-contents/home?workspace=kharis",
    ready: "text=Save and publish",
    act: async (page) => {
      // Open the first section, so the shot shows the slots and the preview
      // rather than a column of collapsed rows. Case-insensitive because the
      // label is upper-cased by CSS, and an accessible name is computed after
      // text-transform.
      await page.getByRole("button", { name: /hero/i }).first().click();
      await page.getByText("Add slide").first().waitFor();
    },
  },
  {
    name: "spotlight",
    path: "/spotlight?workspace=kharis",
    ready: "text=Status, theme & schedule",
  },
  {
    name: "fasting",
    path: "/fasting?workspace=kharis",
    ready: "text=Fasting visibility & schedule copy",
  },
  { name: "pick-workspace", path: "/events", ready: "text=Choose a workspace" },
  { name: "branches", path: "/branches?workspace=general", ready: "main ul li button" },
  {
    name: "branch-editor",
    path: "/branches?workspace=general",
    ready: "main ul li button",
    act: async (page) => {
      await page.locator("main ul li button").first().click();
      // "Save branch" on a new one, "Save changes" on an existing one.
      await page.getByRole("button", { name: /Save (branch|changes)/ }).waitFor();
    },
  },
  { name: "events", path: "/events?workspace=kharis", ready: "text=Night of Worship" },
  {
    name: "event-editor",
    path: "/events?workspace=kharis",
    ready: "text=Night of Worship",
    act: async (page) => {
      await page.getByText("Night of Worship").click();
      await page.getByRole("button", { name: "Save event" }).waitFor();
    },
  },
  {
    name: "announcements",
    path: "/announcements?workspace=kharis",
    ready: "text=Christmas service times",
  },
  { name: "testimonies", path: "/testimonies?workspace=general", ready: "text=Abena Ofori" },
  {
    name: "messages",
    path: "/messages?workspace=kharis",
    ready: "text=Ama Mensah",
    act: async (page) => {
      await page.getByText("Ama Mensah").click();
      await page.getByRole("link", { name: "Reply" }).waitFor();
    },
  },
  { name: "visitors", path: "/visitors?workspace=general", ready: "text=Ruth Appiah" },
  {
    name: "department-videos",
    path: "/department-videos?workspace=general",
    ready: "input[placeholder^='Search 24 departments']",
  },
  {
    name: "grace",
    path: "/workspace/general",
    ready: "text=Department Videos",
    act: async (page) => {
      await page.getByRole("button", { name: "Ask Grace" }).click();
      await page.getByRole("button", { name: "Edit a branch" }).click();
      await page.getByText("Open the branch").waitFor();
    },
  },
  { name: "daily-reading", path: "/daily?workspace=app", ready: "text=The Good Shepherd" },
  {
    name: "reading-plan",
    path: "/daily?workspace=app",
    ready: "text=The Good Shepherd",
    act: async (page) => {
      await page.getByRole("button", { name: "Schedule a run" }).click();
      await page.getByLabel("Starts").fill("2026-12-01");
      const books = page.getByLabel("Book");
      await books.first().selectOption("Isaiah");
      await page.locator("#plan-from-0").fill("60");
      await page.locator("#plan-to-0").fill("66");
      await page.getByRole("button", { name: "Add a book" }).click();
      await page.getByLabel("Book").nth(1).selectOption("Ruth");
      await page.getByText(/readings from/).waitFor();
    },
  },
  {
    name: "daily-message",
    path: "/daily-message?workspace=app",
    ready: "text=Upcoming",
    act: async (page) => {
      await page.getByPlaceholder("Search title, speaker or scripture").fill("grace");
      await page.getByText("Grace for Every Season").waitFor();
    },
  },
  { name: "daily-prayers", path: "/daily-prayers?workspace=app", ready: "text=For our city" },
  { name: "live", path: "/live?workspace=app", ready: "text=Live now" },
  { name: "users", path: "/users?workspace=general", ready: "text=london.admin@kharis.org" },
  {
    name: "user-invite",
    path: "/users?workspace=general",
    ready: "text=london.admin@kharis.org",
    act: async (page) => {
      await page.getByRole("button", { name: "Invite user" }).click();
      await page.locator("#user-email").fill("youth.admin@kharis.org");
      await page.locator("fieldset input[type=checkbox]").first().check();
      await page.getByRole("button", { name: "Send invite" }).waitFor();
    },
  },
];

const HIDE_DEV_UI = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
  * { caret-color: transparent !important; }
`;

async function signInOnce(browser) {
  console.log(`No saved session. Sign in to ${STUDIO} in the Edge window that just opened.`);
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await page.goto(STUDIO);
  await page.locator("nav[aria-label=Studio]").waitFor({ timeout: 5 * 60 * 1000 });
  await mkdir(dirname(AUTH_FILE), { recursive: true });
  await context.storageState({ path: AUTH_FILE });
  await context.close();
}

function sessionOf(state) {
  const origin = state.origins?.find((item) => item.origin === STUDIO);
  const entry = origin?.localStorage?.find((item) => /^sb-.+-auth-token$/.test(item.name));
  if (!entry) throw new Error(`The saved session has no Supabase sign-in for ${STUDIO}.`);
  return JSON.parse(entry.value);
}

function swapEmail(text, realEmail) {
  return realEmail ? text.split(realEmail).join(DEMO_EMAIL) : text;
}

/** The saved session with the real email swapped out, so the UI never shows it. */
function demoState(state, realEmail) {
  return JSON.parse(swapEmail(JSON.stringify(state), realEmail));
}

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
  await page.waitForTimeout(600);
}

async function main() {
  const only = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith("--")));
  let shots = only.size ? SHOTS.filter((shot) => only.has(shot.name)) : SHOTS;
  if (!shots.length) throw new Error(`No shots named ${[...only].join(", ")}.`);
  const api = OFFLINE ? "https://api.screenshots.invalid" : await apiBase();
  const browser = OFFLINE
    ? await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }))
    : await chromium.launch({ channel: "msedge", headless: existsSync(AUTH_FILE) });
  const offline = OFFLINE ? offlineState() : null;
  if (!OFFLINE && !existsSync(AUTH_FILE)) {
    await signInOnce(browser);
  }
  const saved = offline ? offline.state : JSON.parse(await readFile(AUTH_FILE, "utf8"));
  const realEmail = offline ? "" : (sessionOf(saved).user?.email ?? "");
  await mkdir(OUT, { recursive: true });

  let fixtures = null;
  async function data(authorization) {
    if (fixtures) return fixtures;
    if (offline) {
      fixtures = buildFixtures({ branches: DEMO_BRANCH_OPTIONS });
      // Serve them as a table too. Without it the branches query comes back
      // empty, every branch id fails to resolve, and the Users table reports
      // a row of "Removed branch" - a bug in the picture, not in the studio.
      // The whole records go in, so the branch editor has venues and services.
      fixtures.tables.branches = DEMO_BRANCHES;
      return fixtures;
    }
    const response = await fetch(`${api}/v1/studio/data/branches/query`, {
      method: "POST",
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: JSON.stringify({ view: "options", order: "name" }),
    });
    const payload = await response.json().catch(() => null);
    const branches = (Array.isArray(payload?.data) ? payload.data : []).filter(
      (branch) => branch.is_active !== false,
    );
    fixtures = buildFixtures({ branches });
    return fixtures;
  }

  let me = {};

  for (const theme of ["light", "dark"]) {
    const signedIn = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: SCALE,
      colorScheme: theme,
      storageState: demoState(saved, realEmail),
    });
    const signedOut = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: SCALE,
      colorScheme: theme,
    });

    for (const context of [signedIn, signedOut]) {
      await context.addInitScript(
        ({ theme: mode, css }) => {
          try {
            localStorage.setItem("kharis-content-theme", mode);
          } catch {}
          document.addEventListener("DOMContentLoaded", () => {
            const style = document.createElement("style");
            style.textContent = css;
            document.head.appendChild(style);
          });
        },
        { theme, css: HIDE_DEV_UI },
      );

      await context.route(/\/auth\/v1\//, async (route) => {
        // Supabase checks a stored session against /auth/v1/user. Offline that
        // host does not resolve, and the failure signs the made-up session
        // straight back out again.
        if (offline) {
          return route.fulfill({ status: 200, json: offline.session.user });
        }
        const response = await route.fetch();
        const body = swapEmail(await response.text(), realEmail);
        await route.fulfill({ response, body });
      });

      // Origin-agnostic: the studio calls the API through its own /api now
      // (app/api/v1/[...path]), so the request goes to STUDIO, not to `api`.
      // Both shapes end in /v1/studio/..., which is what this matches.
      await context.route("**/v1/studio/**", async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        // Strip the proxy prefix so the paths below read the same either way.
        const path = url.pathname.replace(/^\/api(?=\/v1\/)/, "");
        const origin = request.headers().origin ?? STUDIO;
        const cors = {
          "access-control-allow-origin": origin,
          "access-control-allow-credentials": "true",
        };
        const reply = (value) =>
          route.fulfill({ status: 200, headers: cors, json: { status: true, data: value } });
        if (request.method() === "OPTIONS") {
          if (!offline) return route.continue();
          return route.fulfill({
            status: 204,
            headers: {
              ...cors,
              "access-control-allow-headers": "authorization,content-type",
              "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
            },
          });
        }

        if (path === "/v1/studio/me") {
          const payload = offline
            ? {
                status: true,
                data: {
                  id: "u-1",
                  email: DEMO_EMAIL,
                  role: "super_admin",
                  branchIds: [],
                  workspaces: ["app", "kharis", "kp2"],
                },
              }
            : JSON.parse(swapEmail(await (await route.fetch()).text(), realEmail));
          if (me.role) {
            const { users } = await data(request.headers().authorization);
            const branchIds = users
              .filter((user) => user.role === "branch_admin")
              .flatMap((user) => user.branchIds)
              .slice(0, me.branches ?? 0);
            payload.data = { ...payload.data, role: me.role, branchIds };
            // A branch admin reaches the websites their branches sit on. The
            // API works that out; offline, say so, or workspacesForRole comes
            // back empty and the overview renders "No access yet" instead.
            if (offline && me.role === "branch_admin") {
              payload.data.branchWorkspaces = ["kharis"];
            }
          }
          return route.fulfill({ status: 200, headers: cors, json: payload });
        }

        if (path === "/v1/studio/users" && request.method() === "GET") {
          return reply((await data(request.headers().authorization)).users);
        }

        const match = path.match(/^\/v1\/studio\/data\/([a-z_]+)\/(query|count)$/);
        if (match) {
          const { tables } = await data(request.headers().authorization);
          const rows = tables[match[1]];
          if (rows) {
            const body = request.postDataJSON() ?? {};
            const found = rows.filter((row) => matches(row, body.where));
            if (match[2] === "count") return reply({ count: found.length });
            return reply(body.limit ? found.slice(0, body.limit) : found);
          }
        }
        if (offline) return reply([]);
        return route.continue();
      });

      await context.route(`${STUDIO}/api/sermons/search**`, async (route) => {
        const url = new URL(route.request().url());
        const { catalogue } = await data(route.request().headers().authorization ?? "");
        const ids = (url.searchParams.get("ids") ?? "").split(",").filter(Boolean);
        const needle = (url.searchParams.get("q") ?? "").toLowerCase();
        const sermons = ids.length
          ? catalogue.filter((sermon) => ids.includes(sermon.id))
          : catalogue.filter((sermon) =>
              `${sermon.title} ${sermon.speaker} ${sermon.scripture}`
                .toLowerCase()
                .includes(needle),
            );
        return route.fulfill({ json: { sermons } });
      });

      await context.route(`${STUDIO}/api/chat`, (route) =>
        route.fulfill({
          json: {
            ok: true,
            reply:
              "Branches live under [Branches](/branches?workspace=general). Open the branch, change its details, photos, venues or service times, then press Save branch.",
          },
        }),
      );
    }

    for (const shot of shots) {
      me = shot.me ?? {};
      const page = await (shot.signedIn === false ? signedOut : signedIn).newPage();
      try {
        await page.goto(`${STUDIO}${shot.path}`);
        await page.locator(shot.ready).first().waitFor({ timeout: 30000 });
        await settle(page);
        if (shot.act) {
          await shot.act(page);
          await settle(page);
        }
        await page.mouse.move(0, VIEWPORT.height - 1);
        const file = resolve(OUT, `${shot.name}${theme === "dark" ? "-dark" : ""}.png`);
        await page.screenshot({ path: file, animations: "disabled" });
        console.log(`${theme.padEnd(5)} ${shot.name}`);
      } catch (error) {
        console.log(`${theme.padEnd(5)} ${shot.name}  FAILED: ${String(error).split("\n")[0]}`);
        process.exitCode = 1;
      }
      await page.close();
    }

    // Keep a refreshed token for the next run, with the real email back in
    // place. Offline there is no saved session to keep, and writing one would
    // leave a made-up token where the next real run expects a real one.
    if (!offline) {
      const refreshed = JSON.stringify(await signedIn.storageState());
      await writeFile(
        AUTH_FILE,
        realEmail ? refreshed.split(DEMO_EMAIL).join(realEmail) : refreshed,
      );
    }
    await signedIn.close();
    await signedOut.close();
  }
  await browser.close();
}

// Only when run directly: capture-demo.mjs imports SHOTS from here, and
// importing a module must not open a browser.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
