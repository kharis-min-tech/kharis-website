/**
 * Which network a branch belongs to: the main Kharis church, or KP2.
 *
 * This used to exist three times, and the copies disagreed:
 *
 *   apps/main/src/lib/contact-branches.ts  isKp2Branch     name, group
 *   apps/kp2/lib/branches.ts               isKp2Location   name, slug, group
 *   apps/content/lib/branch-family.ts      branchFamily    name, slug, group
 *
 * main ignored the slug and kp2 ignored a "KP2 ..." name prefix, so a branch
 * with the slug `kp2-x` and a plain name appeared on both sites, and one named
 * "KP2 Manchester" with a plain slug appeared on neither. Nothing in the
 * directory hit either case, but the next branch somebody added could have.
 *
 * `workspace` is now authoritative: migration 007 tagged every branch, and
 * Content Studio writes the column on every save. The name, slug and group
 * matching below is the fallback for a row that somehow arrives undecided --
 * restored from a backup, inserted by hand, or added by something that does not
 * set the column. It is the union of what the three copies checked, so it is at
 * least as generous as each of them was.
 */
export type BranchFamily = "kharis" | "kp2";

export type BranchFamilyFields = {
  workspace?: string | null;
  name?: string | null;
  slug?: string | null;
  group?: string | null;
};

export function branchFamily(row: BranchFamilyFields): BranchFamily {
  // A branch saved as kp2 or kharis is taken at its word.
  if (row.workspace === "kp2") return "kp2";
  if (row.workspace === "kharis") return "kharis";

  // Undecided ('general', null, or anything unrecognised): read it the way the
  // websites used to. `\b` matters -- "KP2X" is not a KP2 branch.
  const named = /^kp2\b/i.test((row.name ?? "").trim());
  const slugged = (row.slug ?? "").toLowerCase().startsWith("kp2-");
  const grouped = /phase 2/i.test(row.group ?? "");
  return named || slugged || grouped ? "kp2" : "kharis";
}

export function isKp2Branch(row: BranchFamilyFields): boolean {
  return branchFamily(row) === "kp2";
}
