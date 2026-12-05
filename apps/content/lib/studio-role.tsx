"use client";

import { createContext, useContext } from "react";
import type { GrantableWorkspace, StudioMe, StudioRole } from "@/lib/studio-api";

export type StudioAccess = {
  email: string;
  role: StudioRole;
  branchIds: string[];
  workspaces: GrantableWorkspace[];
  isSuperAdmin: boolean;
  canEditBranch: (id: string | null | undefined) => boolean;
  canEditWorkspace: (id: string | null | undefined) => boolean;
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
      })
    | null,
  reload: () => void = () => undefined,
): StudioAccess {
  const role = me?.role ?? "none";
  const isSuperAdmin = role === "super_admin";
  const branchIds = role === "none" ? [] : (me?.branchIds ?? []);
  const workspaces = role === "workspace_admin" ? (me?.workspaces ?? []) : [];
  const editable = new Set(role === "branch_admin" ? branchIds : []);
  const editableWorkspaces = new Set<string>(workspaces);
  return {
    email: me?.email ?? "",
    role,
    branchIds,
    workspaces,
    isSuperAdmin,
    canEditBranch: (id) => Boolean(id) && (isSuperAdmin || editable.has(id as string)),
    canEditWorkspace: (id) => Boolean(id) && (isSuperAdmin || editableWorkspaces.has(id as string)),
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
