import { describe, expect, it } from "vitest";
import {
  BRANCH_ADMIN_PAGES,
  WORKSPACES,
  WORKSPACE_ADMIN_PAGES,
  canOpenPath,
  workspaceForHref,
  workspacesForRole,
} from "./workspaces";

describe("workspacesForRole", () => {
  it("gives super admins every workspace, including Users", () => {
    expect(workspacesForRole("super_admin")).toBe(WORKSPACES);
    const general = WORKSPACES.find((workspace) => workspace.id === "general");
    expect(general?.nav.map((item) => item.href)).toContain("/users");
  });

  it("gives accounts with no role nothing", () => {
    expect(workspacesForRole("none")).toEqual([]);
  });

  it("keeps only branch sections for branch admins, and never General", () => {
    const workspaces = workspacesForRole("branch_admin", ["app", "kharis", "kp2"]);
    // "General" holds shared testimonies, the form tables and the studio
    // accounts, so it belongs to super admins alone.
    expect(workspaces.map((workspace) => workspace.id)).toEqual(["app", "kharis", "kp2"]);
    for (const workspace of workspaces) {
      for (const item of workspace.nav) expect(BRANCH_ADMIN_PAGES).toContain(item.href);
    }
    expect(Object.fromEntries(workspaces.map((w) => [w.id, w.description]))).toEqual({
      app: "Events for your branches.",
      kharis: "Branches and Events for your branches.",
      kp2: "Branches and Events for your branches.",
    });
  });

  it("does not show branch admins messages or visitors", () => {
    // The database keeps both with super admins, so the pages would only ever
    // show an empty list and refuse a save.
    expect(BRANCH_ADMIN_PAGES).not.toContain("/messages");
    expect(BRANCH_ADMIN_PAGES).not.toContain("/visitors");
  });

  it("gives workspace admins only the websites they are granted", () => {
    const workspaces = workspacesForRole("workspace_admin", ["kp2"]);
    expect(workspaces.map((workspace) => workspace.id)).toEqual(["kp2"]);
    for (const item of workspaces[0]!.nav) {
      expect(WORKSPACE_ADMIN_PAGES).toContain(item.href);
    }
    expect(workspaces[0]!.description).toBe(
      "Site contents, Spotlight, Fasting, Branches, Events and Announcements for KP2 Website.",
    );
  });

  it("gives a workspace admin with no grant nothing, and can grant several", () => {
    expect(workspacesForRole("workspace_admin")).toEqual([]);
    expect(workspacesForRole("workspace_admin", ["kharis", "app"]).map((w) => w.id)).toEqual([
      "app",
      "kharis",
    ]);
  });

  it("withholds the owner-only sections from workspace admins", () => {
    for (const href of ["/testimonies", "/messages", "/visitors", "/users", "/live", "/plans"]) {
      expect(WORKSPACE_ADMIN_PAGES).not.toContain(href);
    }
  });

  it("does not change the shared workspace list", () => {
    workspacesForRole("branch_admin", ["kharis"]);
    workspacesForRole("workspace_admin", ["kharis"]);
    const general = WORKSPACES.find((workspace) => workspace.id === "general");
    expect(general?.nav.some((item) => item.href === "/sermons")).toBe(false);
    expect(general?.nav.some((item) => item.href === "/newsletter")).toBe(false);
    expect(general?.nav.some((item) => item.href === "/testimonies")).toBe(true);
  });
});

describe("workspaceForHref", () => {
  // Every section link carries a workspace, and the studio bounces one the
  // account cannot open. These used to be hard-coded on the overview.
  it("prefers the asked-for workspace when the account can open it", () => {
    expect(workspaceForHref("super_admin", [], "/events", "kharis")).toBe("kharis");
    expect(workspaceForHref("super_admin", [], "/branches", "general")).toBe("general");
  });

  it("falls back to one the account can open", () => {
    expect(workspaceForHref("workspace_admin", ["kp2"], "/events", "kharis")).toBe("kp2");
    expect(workspaceForHref("branch_admin", ["kharis"], "/branches", "general")).toBe("kharis");
  });

  it("gives null when the section is out of reach, so the link is dropped", () => {
    expect(workspaceForHref("workspace_admin", ["kp2"], "/users", "general")).toBeNull();
    expect(workspaceForHref("branch_admin", ["kharis"], "/announcements", "kharis")).toBeNull();
    expect(workspaceForHref("none", [], "/branches", "general")).toBeNull();
  });
});

describe("canOpenPath", () => {
  it("lets super admins open anything", () => {
    expect(canOpenPath("super_admin", "/users")).toBe(true);
    expect(canOpenPath("super_admin", "/testimonies")).toBe(true);
  });

  it("blocks every section for accounts with no role, but not the overview", () => {
    expect(canOpenPath("none", "/branches")).toBe(false);
    expect(canOpenPath("none", "/events")).toBe(false);
    expect(canOpenPath("none", "/workspace/kharis")).toBe(false);
    expect(canOpenPath("none", "/")).toBe(true);
  });

  it("lets branch admins open home, their workspaces and branch sections", () => {
    const reach = ["kharis", "kp2"];
    expect(canOpenPath("branch_admin", "/", reach)).toBe(true);
    expect(canOpenPath("branch_admin", "/workspace/kp2", reach)).toBe(true);
    expect(canOpenPath("branch_admin", "/branches", reach)).toBe(true);
    expect(canOpenPath("branch_admin", "/events", reach)).toBe(true);
  });

  // The whole point of `reach`: a branch admin whose branches are all on
  // kharis.org has no business in the KP2 workspace, where every list they
  // could open comes back empty.
  it("keeps a branch admin out of a website none of their branches sit on", () => {
    expect(workspacesForRole("branch_admin", ["kharis"]).map((w) => w.id)).toEqual(["kharis"]);
    expect(canOpenPath("branch_admin", "/workspace/kp2", ["kharis"])).toBe(false);
    expect(canOpenPath("branch_admin", "/workspace/kharis", ["kharis"])).toBe(true);
  });

  // Signed in with nothing granted still reaches the overview, which is where
  // it says so. Refusing it left the shell rendering no page at all.
  it("keeps the overview open to an account with nothing granted", () => {
    expect(workspacesForRole("branch_admin", [])).toEqual([]);
    expect(canOpenPath("branch_admin", "/", [])).toBe(true);
    expect(canOpenPath("workspace_admin", "/", [])).toBe(true);
    expect(canOpenPath("none", "/")).toBe(true);
    expect(canOpenPath("branch_admin", "/branches", [])).toBe(false);
    expect(canOpenPath("none", "/branches")).toBe(false);
  });

  it("redirects branch admins away from everything else", () => {
    expect(canOpenPath("branch_admin", "/users", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/sermons", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/messages", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/visitors", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/testimonies", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/workspace/general", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/workspace/unknown", ["kharis", "kp2"])).toBe(false);
    expect(canOpenPath("branch_admin", "/branchesx", ["kharis", "kp2"])).toBe(false);
  });

  it("confines a workspace admin to the websites they were granted", () => {
    const kp2 = ["kp2"];
    expect(canOpenPath("workspace_admin", "/", kp2)).toBe(true);
    expect(canOpenPath("workspace_admin", "/workspace/kp2", kp2)).toBe(true);
    expect(canOpenPath("workspace_admin", "/site-contents", kp2)).toBe(true);
    expect(canOpenPath("workspace_admin", "/announcements", kp2)).toBe(true);
    // Granted kp2 only, so the Kharis workspace page is out of reach.
    expect(canOpenPath("workspace_admin", "/workspace/kharis", kp2)).toBe(false);
    expect(canOpenPath("workspace_admin", "/workspace/general", kp2)).toBe(false);
    expect(canOpenPath("workspace_admin", "/users", kp2)).toBe(false);
    expect(canOpenPath("workspace_admin", "/messages", kp2)).toBe(false);
    expect(canOpenPath("workspace_admin", "/testimonies", kp2)).toBe(false);
  });

  // This is what a workspace admin looked like when the API stopped returning
  // their grant: every section refused, and the overview refused too, so the
  // shell rendered nothing at all.
  it("blocks a workspace admin with no grant, except the overview", () => {
    expect(canOpenPath("workspace_admin", "/site-contents")).toBe(false);
    expect(canOpenPath("workspace_admin", "/workspace/kharis")).toBe(false);
    expect(canOpenPath("workspace_admin", "/")).toBe(true);
  });

  it("only exposes the app workspace pages an app admin can actually save", () => {
    const app = ["app"];
    expect(canOpenPath("workspace_admin", "/daily", app)).toBe(true);
    expect(canOpenPath("workspace_admin", "/daily-message", app)).toBe(true);
    // Plans and Live are other app_config keys / unscoped tables: super admin only.
    expect(canOpenPath("workspace_admin", "/plans", app)).toBe(false);
    expect(canOpenPath("workspace_admin", "/live", app)).toBe(false);
    expect(canOpenPath("workspace_admin", "/daily-prayers", app)).toBe(false);
  });
});
