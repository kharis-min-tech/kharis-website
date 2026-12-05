import { describe, expect, it } from "vitest";
import {
  BRANCH_ADMIN_PAGES,
  WORKSPACES,
  WORKSPACE_ADMIN_PAGES,
  canOpenPath,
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
    const workspaces = workspacesForRole("branch_admin");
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

  it("gives website admins only the websites they are granted", () => {
    const workspaces = workspacesForRole("workspace_admin", ["kp2"]);
    expect(workspaces.map((workspace) => workspace.id)).toEqual(["kp2"]);
    for (const item of workspaces[0]!.nav) {
      expect(WORKSPACE_ADMIN_PAGES).toContain(item.href);
    }
    expect(workspaces[0]!.description).toBe(
      "Site contents, Branches, Events and Announcements for KP2 Website.",
    );
  });

  it("gives a website admin with no grant nothing, and can grant several", () => {
    expect(workspacesForRole("workspace_admin")).toEqual([]);
    expect(workspacesForRole("workspace_admin", ["kharis", "app"]).map((w) => w.id)).toEqual([
      "app",
      "kharis",
    ]);
  });

  it("withholds the owner-only sections from website admins", () => {
    for (const href of ["/testimonies", "/messages", "/visitors", "/users", "/live", "/plans"]) {
      expect(WORKSPACE_ADMIN_PAGES).not.toContain(href);
    }
  });

  it("does not change the shared workspace list", () => {
    workspacesForRole("branch_admin");
    workspacesForRole("workspace_admin", ["kharis"]);
    const general = WORKSPACES.find((workspace) => workspace.id === "general");
    expect(general?.nav.some((item) => item.href === "/sermons")).toBe(false);
    expect(general?.nav.some((item) => item.href === "/newsletter")).toBe(false);
    expect(general?.nav.some((item) => item.href === "/testimonies")).toBe(true);
  });
});

describe("canOpenPath", () => {
  it("lets super admins open anything", () => {
    expect(canOpenPath("super_admin", "/users")).toBe(true);
    expect(canOpenPath("super_admin", "/testimonies")).toBe(true);
  });

  it("blocks every page for accounts with no role", () => {
    expect(canOpenPath("none", "/")).toBe(false);
    expect(canOpenPath("none", "/branches")).toBe(false);
  });

  it("lets branch admins open home, their workspaces and branch sections", () => {
    expect(canOpenPath("branch_admin", "/")).toBe(true);
    expect(canOpenPath("branch_admin", "/workspace/kp2")).toBe(true);
    expect(canOpenPath("branch_admin", "/branches")).toBe(true);
    expect(canOpenPath("branch_admin", "/events")).toBe(true);
  });

  it("redirects branch admins away from everything else", () => {
    expect(canOpenPath("branch_admin", "/users")).toBe(false);
    expect(canOpenPath("branch_admin", "/sermons")).toBe(false);
    expect(canOpenPath("branch_admin", "/messages")).toBe(false);
    expect(canOpenPath("branch_admin", "/visitors")).toBe(false);
    expect(canOpenPath("branch_admin", "/testimonies")).toBe(false);
    expect(canOpenPath("branch_admin", "/workspace/general")).toBe(false);
    expect(canOpenPath("branch_admin", "/workspace/unknown")).toBe(false);
    expect(canOpenPath("branch_admin", "/branchesx")).toBe(false);
  });

  it("confines a website admin to the websites they were granted", () => {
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

  it("blocks a website admin with no grant", () => {
    expect(canOpenPath("workspace_admin", "/site-contents")).toBe(false);
    expect(canOpenPath("workspace_admin", "/")).toBe(false);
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
