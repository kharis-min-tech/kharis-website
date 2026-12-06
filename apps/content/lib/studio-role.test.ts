import { describe, expect, it } from "vitest";
import { studioAccess } from "./studio-role";

describe("studioAccess", () => {
  it("gives nothing when the account is unknown", () => {
    const access = studioAccess(null);
    expect(access.role).toBe("none");
    expect(access.isSuperAdmin).toBe(false);
    expect(access.branchIds).toEqual([]);
    expect(access.reach).toEqual([]);
    expect(access.canEdit({ branchId: "b1" })).toBe(false);
  });

  it("ignores branch ids on an account with no role", () => {
    const access = studioAccess({ role: "none", branchIds: ["b1"] });
    expect(access.branchIds).toEqual([]);
    expect(access.reach).toEqual([]);
    expect(access.canEdit({ branchId: "b1" })).toBe(false);
  });

  it("limits a branch admin to their branches", () => {
    const access = studioAccess({ role: "branch_admin", branchIds: ["b1", "b2"] });
    expect(access.isSuperAdmin).toBe(false);
    expect(access.canEdit({ branchId: "b1" })).toBe(true);
    expect(access.canEdit({ branchId: "b3" })).toBe(false);
    expect(access.canEdit({ branchId: null })).toBe(false);
    expect(access.canEdit({ branchId: "" })).toBe(false);
  });

  // The website is not theirs to run, even where their branch sits on it:
  // this is what keeps a branch admin out of a whole site's events.
  it("does not let a branch admin edit by workspace", () => {
    const access = studioAccess({
      role: "branch_admin",
      branchIds: ["b1"],
      branchWorkspaces: ["kharis"],
    });
    expect(access.canEdit({ workspace: "kharis" })).toBe(false);
    expect(access.canEdit({ branchId: "b9", workspace: "kharis" })).toBe(false);
    expect(access.workspaces).toEqual([]);
  });

  // A branch admin reaches only the websites their branches sit on, so the
  // sidebar stops offering a site where every list would be empty.
  it("reaches the websites a branch admin's branches belong to", () => {
    const access = studioAccess({
      role: "branch_admin",
      branchIds: ["b1", "b2"],
      branchWorkspaces: ["kharis", "kharis"],
    });
    expect(access.reach).toEqual(["kharis"]);
  });

  // The bug this replaced: a workspace admin carries no branch ids, so the old
  // branch-only check said they could edit nothing at all.
  it("lets a workspace admin edit their website's rows", () => {
    const access = studioAccess({
      role: "workspace_admin",
      branchIds: [],
      workspaces: ["kharis"],
    });
    expect(access.reach).toEqual(["kharis"]);
    expect(access.canEdit({ branchId: "b1", workspace: "kharis" })).toBe(true);
    expect(access.canEdit({ branchId: "b1", workspace: "kp2" })).toBe(false);
    expect(access.canEdit({ workspace: "kharis" })).toBe(true);
    expect(access.canEdit({ branchId: "b1" })).toBe(false);
  });

  it("lets a super admin edit anything, including a row that belongs to nobody", () => {
    const access = studioAccess({ role: "super_admin", branchIds: [] });
    expect(access.isSuperAdmin).toBe(true);
    expect(access.canEdit({ branchId: "anything" })).toBe(true);
    expect(access.canEdit({ workspace: "kp2" })).toBe(true);
    expect(access.canEdit({})).toBe(true);
    expect(access.reach).toContain("general");
  });

  it("passes reload through", () => {
    let calls = 0;
    studioAccess(null, () => {
      calls += 1;
    }).reload();
    expect(calls).toBe(1);
  });
});
