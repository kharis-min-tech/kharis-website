import { studioData, type StudioResource } from "@/lib/studio-data";

/**
 * Saving a row only if nobody has touched it since the editor opened.
 *
 * A studio editor fills its form from a row it listed and writes every field
 * back. Without a check, two people on the same event or branch both save and
 * the second one's form wins outright, silently. So the row carries an
 * `updated_at` the database stamps on every write, and the save goes out as a
 * conditional UPDATE: match the id *and* the version that was read. If the row
 * has moved on, the filter matches nothing and the write never happens.
 *
 * See supabase/migrations/013_row_versions.sql for the column and its trigger.
 */

/** A row whose version the studio tracks. */
export type Versioned = { updated_at?: string | null };

/** The version to send back with a save, or null for a row that has none yet. */
export function versionOf(row: Versioned | null | undefined) {
  const value = row?.updated_at;
  return typeof value === "string" && value ? value : null;
}

export class StaleRowError extends Error {
  constructor(
    /** What to do about it, decided by re-reading the row. */
    readonly reason: "changed" | "deleted" | "refused",
    message: string,
  ) {
    super(message);
    this.name = "StaleRowError";
  }
}

export function isStaleRowError(error: unknown): error is StaleRowError {
  return error instanceof StaleRowError;
}

/**
 * Why a conditional update matched nothing.
 *
 * Row Level Security narrows an UPDATE to nothing in exactly the same way a
 * stale version does, so "0 rows changed" on its own cannot tell an editor
 * what went wrong. Re-reading the row by id separates the three cases, and
 * costs a request only on the path that already failed.
 */
async function diagnose(resource: StudioResource, id: string, version: string) {
  const [row] = await studioData.list<Versioned>(resource, { where: { id }, limit: 1 });
  if (!row) return "deleted" as const;
  return versionOf(row) === version ? ("refused" as const) : ("changed" as const);
}

const MESSAGES = {
  changed: (what: string) =>
    `Someone else saved this ${what} while you had it open. Your changes were not applied, so theirs are not lost. Close this, open it again, and redo your edit.`,
  deleted: (what: string) => `This ${what} was deleted while you had it open.`,
  refused: () => "You don't have permission to change this.",
};

/**
 * Updates a row if its version still matches, and throws {@link StaleRowError}
 * if it does not.
 *
 * `what` names the thing in the message an editor reads, for example "event".
 */
export async function updateIfUnchanged(
  resource: StudioResource,
  id: string,
  version: string,
  patch: Record<string, unknown>,
  what: string,
) {
  const changed = await studioData.updateWhere(resource, { id, updated_at: version }, patch);
  if (changed) return;
  const reason = await diagnose(resource, id, version);
  throw new StaleRowError(reason, MESSAGES[reason](what));
}
