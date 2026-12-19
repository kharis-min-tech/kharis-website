import type { StudioRole } from "@/lib/studio-api";

export const WORKSPACE_IDS = ["general", "app", "kharis", "kp2"] as const;

export type WorkspaceId = (typeof WORKSPACE_IDS)[number];

export function isWorkspaceId(value: string | null | undefined): value is WorkspaceId {
  return WORKSPACE_IDS.includes(value as WorkspaceId);
}

export type StudioNavItem = {
  href: string;
  label: string;
};

export type StudioWorkspace = {
  id: WorkspaceId;
  name: string;
  description: string;
  nav: StudioNavItem[];
};

const generalNav: StudioNavItem[] = [
  { href: "/spotlight", label: "Spotlight" },
  { href: "/fasting", label: "Fasting" },
  { href: "/branches", label: "Branches" },
  { href: "/department-videos", label: "Department Videos" },
  { href: "/documents", label: "Documents" },
  { href: "/testimonies", label: "Testimonies" },
  { href: "/visitors", label: "Visitors" },
  { href: "/messages", label: "Messages" },
  { href: "/users", label: "Users" },
];

const appNav: StudioNavItem[] = [
  { href: "/events", label: "Events" },
  { href: "/announcements", label: "Announcements" },
  { href: "/daily", label: "Daily Reading" },
  { href: "/daily-message", label: "Daily Message" },
  { href: "/daily-prayers", label: "Daily Prayers" },
  { href: "/plans", label: "Plans" },
  { href: "/live", label: "Live" },
];

const kharisNav: StudioNavItem[] = [
  { href: "/site-contents", label: "Site contents" },
  { href: "/spotlight", label: "Spotlight" },
  { href: "/fasting", label: "Fasting" },
  { href: "/branches", label: "Branches" },
  { href: "/events", label: "Events" },
  { href: "/testimonies", label: "Testimonies" },
  { href: "/announcements", label: "Announcements" },
  { href: "/messages", label: "Messages" },
];

const kp2Nav: StudioNavItem[] = [
  { href: "/site-contents", label: "Site contents" },
  { href: "/spotlight", label: "Spotlight" },
  { href: "/fasting", label: "Fasting" },
  { href: "/branches", label: "Branches" },
  { href: "/events", label: "Events" },
  { href: "/testimonies", label: "Testimonies" },
  { href: "/announcements", label: "Announcements" },
  { href: "/messages", label: "Messages" },
];

export const WORKSPACES: StudioWorkspace[] = [
  {
    id: "general",
    name: "General",
    description:
      "Shared content: branches, all testimonies, visitors, contact messages, and studio users.",
    nav: generalNav,
  },
  {
    id: "app",
    name: "Mobile App",
    description:
      "App events, announcements, daily reading, daily messages, daily prayers, plans, and live stream.",
    nav: appNav,
  },
  {
    id: "kharis",
    name: "Kharis Website",
    description:
      "Site contents, events, testimonies, announcements, and contact messages for kharis.org.",
    nav: kharisNav,
  },
  {
    id: "kp2",
    name: "KP2 Website",
    description:
      "Site contents, events, testimonies, announcements, and contact messages for kharis.org/kp2.",
    nav: kp2Nav,
  },
];

export function workspaceById(id: string | null | undefined) {
  return WORKSPACES.find((workspace) => workspace.id === id) ?? null;
}

/**
 * The only sections a branch admin can use. RLS scopes their rows to their
 * branches.
 *
 * Messages and visitors are deliberately absent. Both hold what the public
 * typed into a form -- names, email addresses, phone numbers -- and the
 * database now keeps them with super admins, so showing the pages here would
 * only produce an empty list and a refused save.
 */
export const BRANCH_ADMIN_PAGES = ["/branches", "/events"];

/**
 * The sections a workspace admin can use, within the workspaces they are granted.
 *
 * Absent on purpose, because the database keeps each one with super admins:
 * Testimonies and Messages (shared content and personal data), Live and
 * Documents (other app_config keys, where only the site_contents_* rows are
 * workspace-scoped), Plans and Daily Prayers (no workspace column to scope by),
 * Department Videos and Users.
 */
export const WORKSPACE_ADMIN_PAGES = [
  "/site-contents",
  "/spotlight",
  "/fasting",
  "/branches",
  "/events",
  "/announcements",
  "/daily",
  "/daily-message",
];

function listLabels(nav: StudioNavItem[]) {
  const labels = nav.map((item) => item.label);
  if (labels.length < 2) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
}

/**
 * Workspaces and sections the account can open. A workspace with nothing left
 * is hidden.
 *
 * `reach` is the workspaces the account touches at all: the granted websites
 * for a workspace admin, and the websites their branches belong to for a branch
 * admin. A workspace outside it is not shown, because every list inside it
 * would come back empty - someone who looks after a Kharis branch has no
 * business seeing the KP2 website in their sidebar.
 *
 * "General" never appears for anyone but a super admin: it holds the shared
 * testimonies, the form tables and the studio accounts themselves.
 */
export function workspacesForRole(
  role: StudioRole,
  reach: readonly string[] = [],
): StudioWorkspace[] {
  if (role === "super_admin") return WORKSPACES;
  if (role !== "branch_admin" && role !== "workspace_admin") return [];

  const pages = role === "workspace_admin" ? WORKSPACE_ADMIN_PAGES : BRANCH_ADMIN_PAGES;
  return WORKSPACES.flatMap((workspace) => {
    if (workspace.id === "general") return [];
    if (!reach.includes(workspace.id)) return [];
    const nav = workspace.nav.filter((item) => pages.includes(item.href));
    if (!nav.length) return [];
    const scope = role === "workspace_admin" ? workspace.name : "your branches";
    return [{ ...workspace, nav, description: `${listLabels(nav)} for ${scope}.` }];
  });
}

/**
 * A workspace the account can open that holds `href`, preferring `wanted`.
 *
 * Every link to a section needs a workspace in its query string, and the
 * studio bounces a workspace the account cannot open back to the overview.
 * Hard-coding one - "/events?workspace=kharis" on the overview, say - sent a
 * KP2 admin somewhere they are not allowed. Null means don't offer the link.
 */
export function workspaceForHref(
  role: StudioRole,
  reach: readonly string[],
  href: string,
  wanted?: WorkspaceId,
): WorkspaceId | null {
  const options = workspacesForRole(role, reach).filter((workspace) =>
    workspace.nav.some((item) => item.href === href),
  );
  const preferred = options.find((workspace) => workspace.id === wanted);
  return (preferred ?? options[0])?.id ?? null;
}

/** Whether the account may open a studio path. Anything else redirects to /. */
export function canOpenPath(role: StudioRole, pathname: string, reach: readonly string[] = []) {
  if (role === "super_admin") return true;
  // The overview is always open to a signed-in account, even one with nothing
  // granted. It is where they are told so. Refusing it meant the shell
  // rendered no page at all and redirected to the page it had just refused:
  // a black screen and a loop, instead of "no access yet".
  if (pathname === "/") return true;
  const workspaces = workspacesForRole(role, reach);
  if (!workspaces.length) return false;
  if (pathname.startsWith("/workspace/")) {
    return workspaces.some((workspace) => pathname === `/workspace/${workspace.id}`);
  }
  return workspaces.some((workspace) =>
    workspace.nav.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
}

export function hrefWithWorkspace(href: string, workspace: WorkspaceId | null) {
  if (!workspace) return href;
  return `${href}?workspace=${workspace}`;
}
