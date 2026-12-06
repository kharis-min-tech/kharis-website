import type { ContactMessage, EventRow } from "./types";

/**
 * Demo mode: the studio with nobody signed in and no database behind it.
 *
 * It exists so the screens can be walked through locally - a design review, a
 * screenshot, showing someone how it works - without Supabase keys, without
 * the Kharis API, and with no way to touch real content. Everything a page
 * tries to read is answered from here, every write succeeds and changes
 * nothing, and the shell carries a banner so nothing on screen can be
 * mistaken for the live site.
 *
 * Needs two things at once: a development build, and
 * NEXT_PUBLIC_STUDIO_DEMO set to exactly "1".
 *
 * The NODE_ENV test is what makes that a guarantee rather than a convention.
 * An unset NEXT_PUBLIC_ variable is not inlined as a constant - it compiles
 * to a lookup on the env shim - so on its own it would be a variable name a
 * deployment could set. NODE_ENV is replaced with a literal at build time, so
 * in a production build this whole function folds to false and everything
 * behind it is dropped from the bundle.
 */
export function isDemo() {
  return process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_STUDIO_DEMO === "1";
}

export const DEMO_EMAIL = "demo@kharis.org";

const DEMO_ME = {
  id: "00000000-0000-4000-8000-000000000001",
  email: DEMO_EMAIL,
  role: "super_admin",
  branchIds: [] as string[],
  workspaces: ["app", "kharis", "kp2"],
};

const DAY = 24 * 60 * 60 * 1000;

function soon(days: number, hour = 10, minute = 30) {
  const when = new Date(Date.now() + days * DAY);
  when.setHours(hour, minute, 0, 0);
  return when.toISOString();
}

function ago(days: number) {
  return new Date(Date.now() - days * DAY).toISOString();
}

const EVENTS: EventRow[] = [
  {
    id: "demo-event-1",
    title: "Sunday Service",
    description: "Every Sunday, in every branch.",
    location: null,
    branch_id: null,
    branch_name: null,
    start_time: soon(2),
    end_time: null,
    recurrence: "weekly",
    recurrence_days: [0],
    recurrence_until: null,
    is_featured: true,
    image_url: null,
    category: "service",
    sites: ["kharis"],
    workspace: "kharis",
  },
  {
    id: "demo-event-2",
    title: "Carol Service",
    description: "Readings and carols, followed by refreshments.",
    location: "Kharis London",
    branch_id: null,
    branch_name: "Kharis London",
    start_time: soon(13, 18),
    end_time: null,
    recurrence: "none",
    recurrence_days: null,
    recurrence_until: null,
    is_featured: false,
    image_url: null,
    category: "fellowship",
    sites: ["kharis"],
    workspace: "kharis",
  },
  {
    id: "demo-event-3",
    title: "Watchnight",
    description: "Seeing the new year in together.",
    location: null,
    branch_id: null,
    branch_name: null,
    start_time: soon(26, 22),
    end_time: null,
    recurrence: "none",
    recurrence_days: null,
    recurrence_until: null,
    is_featured: true,
    image_url: null,
    category: "service",
    sites: ["kharis", "kp2"],
    workspace: "kharis",
  },
];

/** Invented people. Real messages hold personal data and never belong here. */
const MESSAGES: ContactMessage[] = [
  {
    id: "demo-message-1",
    first_name: "Ada",
    last_name: "Nwosu",
    email: "ada@example.com",
    phone: null,
    topic: "Planning a visit",
    branch_id: null,
    branch_name: "Kharis London",
    message: "Is there parking near the London branch on a Sunday morning?",
    workspace: "general",
    status: "new",
    created_at: ago(1),
  },
  {
    id: "demo-message-2",
    first_name: "Tom",
    last_name: "Baptiste",
    email: "tom@example.com",
    phone: null,
    topic: "Serving",
    branch_id: null,
    branch_name: null,
    message: "I play bass and would like to join the worship team.",
    workspace: "general",
    status: "read",
    created_at: ago(4),
  },
];

/**
 * Answers one studio API call.
 *
 * Anything not named here comes back as an empty list, a zero count or a
 * silent success, which is what every screen is already built to handle -
 * so a page added later shows its empty state rather than an error.
 */
export async function demoRequest(path: string, init: { method?: string; body?: unknown } = {}) {
  if (path === "/v1/studio/me") return DEMO_ME;
  if (path === "/v1/studio/users") return [DEMO_ME];

  const query = path.match(/^\/v1\/studio\/data\/([a-z_]+)\/query$/);
  if (query) {
    const resource = query[1];
    // app_config is left empty on purpose: with no saved media, every slot
    // falls back to the picture built into the site, so the thumbnails are
    // the websites' real photographs and the gaps are the real gaps.
    if (resource === "events") return EVENTS;
    if (resource === "contact_messages") return MESSAGES;
    return [];
  }

  if (/^\/v1\/studio\/data\/[a-z_]+\/count$/.test(path)) return { count: 0 };

  // Writes: report success, keep nothing. A save shows its confirmation and
  // the page carries on with what it already has in memory.
  const method = (init.method ?? "GET").toUpperCase();
  if (method === "PATCH") return { changed: 1 };
  if (method === "POST" || method === "PUT" || method === "DELETE") return null;

  return null;
}
