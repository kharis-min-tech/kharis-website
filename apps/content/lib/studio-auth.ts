import { getStudioMe, type GrantableWorkspace, type StudioMe } from "@/lib/studio-api";
import { studioData } from "@/lib/studio-data";

export type StudioSession = { me: StudioMe; token: string };

/** Checks the request's bearer token with the Kharis API. Null when it is missing or invalid. */
export async function studioUserFromRequest(request: Request): Promise<StudioSession | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!token) return null;
  try {
    const me = await getStudioMe(token);
    return me.id ? { me, token } : null;
  } catch {
    return null;
  }
}

/**
 * R2 is outside RLS, so upload routes check the account's role before writing.
 *
 * A workspace admin reaches a branch through its workspace, which the account
 * does not carry -- so this reads the branch row to find out. Every studio role
 * but "none" may read `branches`, and the lookup runs as the caller, so a
 * refused read is the same answer as a workspace mismatch.
 */
export async function studioCanEditBranch(studio: StudioSession, branchId: string) {
  if (studio.me.role === "super_admin") return true;
  if (studio.me.role === "branch_admin") return studio.me.branchIds.includes(branchId);
  if (studio.me.role === "workspace_admin") {
    const workspace = await studioBranchWorkspace(studio, branchId);
    return Boolean(workspace && studio.me.workspaces.includes(workspace as GrantableWorkspace));
  }
  return false;
}

export async function studioIsSuperAdmin(studio: StudioSession) {
  return studio.me.role === "super_admin";
}

/**
 * Whether the account may change the content of a website.
 *
 * Uploading is not publishing. The bytes land in R2 under a generated key; what
 * puts a file on a site is the site_contents_* row in app_config, and RLS
 * scopes that by key. So a workspace admin uploading into a shared folder cannot
 * reach a site they were not granted.
 */
export async function studioCanEditWorkspace(studio: StudioSession, workspace: string) {
  if (studio.me.role === "super_admin") return true;
  return (
    studio.me.role === "workspace_admin" &&
    studio.me.workspaces.includes(workspace as GrantableWorkspace)
  );
}

/** Whether the account runs at least one website. */
export async function studioRunsAnyWorkspace(studio: StudioSession) {
  if (studio.me.role === "super_admin") return true;
  return studio.me.role === "workspace_admin" && studio.me.workspaces.length > 0;
}

/** The workspace a branch belongs to, as the signed-in account sees it. */
async function studioBranchWorkspace(studio: StudioSession, branchId: string) {
  const [row] = await studioData.list<{ workspace: string | null }>(
    "branches",
    { where: { id: branchId }, limit: 1 },
    { token: studio.token },
  );
  return row?.workspace ?? null;
}

/** The branch row as the signed-in user sees it, or null. */
export async function studioBranch(studio: StudioSession, branchId: string) {
  const [row] = await studioData.list<{
    id: string;
    hero_image_url: string | null;
    pastor_image_url: string | null;
  }>("branches", { where: { id: branchId }, limit: 1 }, { token: studio.token });
  return row ?? null;
}

/** Media rows tied to a branch (by branch_id or owner_id). */
export async function studioBranchMedia(studio: StudioSession, branchId: string) {
  return studioData.list<{ url: string | null; storage_path: string | null }>(
    "media",
    { where: { branch: branchId } },
    { token: studio.token },
  );
}
