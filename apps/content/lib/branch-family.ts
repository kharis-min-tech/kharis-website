import type { WorkspaceId } from "@/lib/workspaces";

/**
 * Which network a branch belongs to. Saved as the branch's workspace.
 *
 * The classifier itself lives in shared/, because the main site and KP2 decide
 * the same thing and used to each have their own slightly different copy.
 */
export {
  branchFamily,
  isKp2Branch,
  type BranchFamily,
  type BranchFamilyFields,
} from "../../../shared/branch-family";
import type { BranchFamily } from "../../../shared/branch-family";

export const FAMILY_LABEL: Record<BranchFamily, string> = {
  kharis: "Kharis Church",
  kp2: "KP2",
};

/** The family a new branch starts in, from the workspace the studio is open in. */
export function defaultFamily(workspace: WorkspaceId | null): BranchFamily {
  return workspace === "kp2" ? "kp2" : "kharis";
}

/** Where the branch page lives on the public site, without the scheme. */
export function branchPagePath(family: BranchFamily, slug: string) {
  const tail = slug.trim() || "…";
  return family === "kp2" ? `kharis.org/kp2/branches/${tail}` : `kharis.org/locations/${tail}`;
}
