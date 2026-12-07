"use client";

import { createContext, useContext } from "react";
import type { GrantableWorkspace, StudioMe, StudioRole } from "@/lib/studio-api";
import { WORKSPACE_IDS } from "./workspaces";

/** A row that belongs to a branch, a website, or both. */
export type OwnedRow = {
  branchId?: string | null;
  workspace?: string | null;
};

export type StudioAccess = {
  email: string;
  role: StudioRole;
  branchIds: string[];
  /** Websites granted to a workspace admin. Empty for every other role. */
  workspaces: GrantableWorkspace[];
  /** Websites the account touches at all, whichever role it holds. */
  reach: string[];
  isSuperAdmin: boolean;
  /**
   * Whether the account may change a row, mirroring the RLS predicate
   * `can_edit_branch(branch) or studio_can_edit_workspace(workspace)`.
   */
  canEdit: (row: OwnedRow) => boolean;
  reload: () => void;
};

/**
 * What the signed-in account may edit. RLS enforces the same rules on the
 * server, and it is the only place that matters: the studio browser holds the
 * publishable key, so none of this is a boundary. It decides what to show.
 */
export function studioAccess(
  me:
    | (Pick<StudioMe, "role" | "branchIds"> & {
        email?: string;
        workspaces?: GrantableWorkspace[];
        /** Websites the account's branches belong to. Only a branch admin has any. */
        branchWorkspaces?: readonly string[];
      })
    | null,
  reload: () => void = () => undefined,
): StudioAccess {
  const role = me?.role ?? "none";
  const isSuperAdmin = role === "super_admin";
  const branchIds = role === "none" ? [] : (me?.branchIds ?? []);
  const workspaces = role === "workspace_admin" ? (me?.workspaces ?? []) : [];
  const editableBranches = new Set(role === "branch_admin" ? branchIds : []);
  const editableWorkspaces = new Set<string>(workspaces);

  // A branch admin reaches the websites their branches sit on; a workspace admin
  // the ones they were granted. Super admins reach all of them, and nobody
  // asks, because every check short-circuits on the role first.
  const reach = isSuperAdmin
    ? [...WORKSPACE_IDS]
    : role === "branch_admin"
      ? [...new Set(me?.branchWorkspaces ?? [])]
      : [...editableWorkspaces];

  return {
    email: me?.email ?? "",
    role,
    branchIds,
    workspaces,
    reach,
    isSuperAdmin,
    canEdit: ({ branchId, workspace }) =>
      isSuperAdmin ||
      (Boolean(branchId) && editableBranches.has(branchId as string)) ||
      (Boolean(workspace) && editableWorkspaces.has(workspace as string)),
    reload,
  };
}

const StudioRoleContext = createContext<StudioAccess>(studioAccess(null));

export function StudioRoleProvider({
  value,
  children,
}: {
  value: StudioAccess;
  children: React.ReactNode;
}) {
  return <StudioRoleContext.Provider value={value}>{children}</StudioRoleContext.Provider>;
}

export function useStudioRole() {
  return useContext(StudioRoleContext);
}
