import { describeReadingReference } from "@/lib/bible-reference";
import { updateIfUnchanged } from "@/lib/row-version";
import { studioData, type StudioResource, type Where } from "@/lib/studio-data";
import type {
  ContactMessage,
  ContactStatus,
  DailyEntryRow,
  DailyKind,
  DailyMessageRow,
  EventCategory,
  EventRow,
  EventSite,
  LiveSettings,
  NewsRow,
  TestimonyRow,
  VisitorRow,
} from "@/lib/types";
import type { WorkspaceId } from "@/lib/workspaces";
import { visitorPayload, type VisitorDraft } from "@/lib/visitors";

/**
 * Saves one row of a studio list, refusing to overwrite someone else's work.
 *
 * `version` is the `updated_at` that came back with the row the editor was
 * filled from. When it is there, the write is conditional on it and a row that
 * has moved on is refused; see lib/row-version.ts. When it is not, this falls
 * back to the plain write it always did, so the studio still works against a
 * database where 013_row_versions.sql has not been applied yet.
 */
async function saveRow(
  resource: StudioResource,
  what: string,
  row: { id?: string; version?: string | null },
  fields: Record<string, unknown>,
) {
  if (row.id && row.version) {
    await updateIfUnchanged(resource, row.id, row.version, fields, what);
    return;
  }
  await studioData.upsert(resource, row.id ? { ...fields, id: row.id } : fields);
}

const EVENT_SITES = new Set<EventSite>(["kharis", "kp2", "app", "general"]);

function asSites(value: string[]): EventSite[] {
  return value.filter((site): site is EventSite => EVENT_SITES.has(site as EventSite));
}

export async function listEvents(workspace: WorkspaceId) {
  const rows = await studioData.list<EventRow>("events", { order: "-start_time" });
  return rows.filter((row) => {
    if (row.workspace === workspace) return true;
    if (!row.workspace && row.sites?.includes(workspace as EventSite)) return true;
    return false;
  });
}

export type EventInput = {
  id?: string;
  /** The row's `updated_at` when the editor opened it. */
  version?: string | null;
  title: string;
  description: string;
  location: string;
  branchId: string;
  branchName: string;
  startTime: string;
  endTime: string | null;
  category: EventCategory;
  recurrence: "none" | "weekly";
  recurrenceDays: number[];
  recurrenceUntil: string;
  sites: string[];
  featured: boolean;
  imageUrl: string;
  workspace: WorkspaceId;
};

export async function saveEvent(input: EventInput) {
  if (!input.title.trim()) throw new Error("An event needs a title.");
  if (!input.startTime) throw new Error("Choose a date and time.");
  const payload = {
    title: input.title.trim(),
    description: input.description.trim() || null,
    location: input.location.trim() || null,
    branch_id: input.branchId || null,
    branch_name: input.branchName.trim() || null,
    start_time: input.startTime,
    end_time: input.endTime,
    category: input.category,
    recurrence: input.recurrence,
    recurrence_days: input.recurrence === "weekly" ? input.recurrenceDays : [],
    recurrence_until:
      input.recurrence === "weekly" && input.recurrenceUntil ? input.recurrenceUntil : null,
    sites: asSites(input.sites),
    is_featured: input.featured,
    image_url: input.imageUrl.trim() || null,
    workspace: input.workspace,
  };
  await saveRow("events", "event", input, payload);
}

export async function deleteEvent(id: string) {
  await studioData.remove("events", id);
}

export async function listNews(workspace: WorkspaceId) {
  return studioData.list<NewsRow>("news", { where: { workspace }, order: "-created_at" });
}

export async function saveNews(
  row: Omit<NewsRow, "id"> & { id?: string; version?: string | null },
) {
  if (!row.title.trim()) throw new Error("An announcement needs a title.");
  const payload = {
    workspace: row.workspace,
    title: row.title.trim(),
    body: row.body?.trim() || null,
    image: row.image?.trim() || null,
    published: Boolean(row.published),
  };
  await saveRow("news", "announcement", row, payload);
}

export async function deleteNews(id: string) {
  await studioData.remove("news", id);
}

/** General lists every testimony; other workspaces only their own. */
export async function listTestimonies(workspace: WorkspaceId) {
  return studioData.list<TestimonyRow>("testimonies", {
    where: workspace === "general" ? {} : { workspace },
    order: "name",
  });
}

export async function saveTestimony(
  row: Omit<TestimonyRow, "id"> & { id?: string; version?: string | null },
) {
  if (!row.name.trim()) throw new Error("A testimony needs a name.");
  const payload = {
    name: row.name.trim(),
    branch_name: row.branch_name?.trim() || null,
    category: row.category?.trim() || null,
    short_description: row.short_description?.trim() || null,
    description: row.description?.trim() || null,
    image_url: row.image_url?.trim() || null,
    is_anonymous: Boolean(row.is_anonymous),
    workspace: row.workspace,
    is_featured: Boolean(row.is_featured),
    is_featured_giving: Boolean(row.is_featured_giving),
    is_published: Boolean(row.is_published),
  };
  await saveRow("testimonies", "testimony", row, payload);
}

export async function deleteTestimony(id: string) {
  await studioData.remove("testimonies", id);
}

export async function listVisitors() {
  return studioData.list<VisitorRow>("visitors", { order: "-created_at" });
}

export async function saveVisitor(draft: VisitorDraft, id?: string, version?: string | null) {
  await saveRow("visitors", "visitor", { id, version }, visitorPayload(draft));
}

export async function deleteVisitor(id: string) {
  await studioData.remove("visitors", id);
}

export async function listDaily(workspace: WorkspaceId, kind: DailyKind) {
  return studioData.list<DailyEntryRow>("daily_entries", {
    where: { workspace, kind },
    order: "-date",
  });
}

/**
 * Postgres refusing a second entry on a day that already has one.
 *
 * 012_daily_entries_one_per_day.sql added the index. The studio treats the
 * clash as something to tell the person about rather than something to work
 * around, so this only has to recognise it.
 */
export function isDuplicateDayError(message: string) {
  return /daily_entries_one_per_day|duplicate key value/i.test(message);
}

export function duplicateDayMessage(kind: DailyKind) {
  const what = kind === "reading" ? "reading" : "prayer";
  return `There is already a ${what} on that date. Open that day to change it.`;
}

export async function saveDaily(
  row: Omit<DailyEntryRow, "id"> & { id?: string; version?: string | null },
) {
  if (!row.title?.trim()) throw new Error("Add a title.");
  if (row.kind === "reading" && row.reference?.trim()) {
    const check = describeReadingReference(row.reference);
    if (!check.ok) throw new Error(check.message);
  }
  const payload = {
    workspace: row.workspace,
    kind: row.kind,
    date: row.date || null,
    title: row.title.trim(),
    body: row.body?.trim() || null,
    reference: row.reference?.trim() || null,
  };
  try {
    await saveRow("daily_entries", "entry", row, payload);
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "";
    if (isDuplicateDayError(message)) throw new Error(duplicateDayMessage(row.kind ?? "reading"));
    throw caught;
  }
}

export async function deleteDaily(id: string) {
  await studioData.remove("daily_entries", id);
}

export async function listDailyMessages() {
  return studioData.list<DailyMessageRow>("daily_messages", { order: "date" });
}

export async function saveDailyMessage(row: {
  id?: string;
  version?: string | null;
  date: string;
  sermonId: string;
  sermonTitle?: string;
  note: string;
  workspace: WorkspaceId;
}) {
  if (!row.date) throw new Error("Choose a date.");
  if (!row.sermonId) throw new Error("Choose a sermon.");
  const payload = {
    date: row.date,
    day: row.date,
    workspace: row.workspace,
    sermon_id: row.sermonId,
    sermon_title: row.sermonTitle?.trim() || null,
    note: row.note.trim() || null,
  };
  if (row.id && row.version) {
    await updateIfUnchanged("daily_messages", row.id, row.version, payload, "daily message");
    return;
  }
  // An update rather than an upsert: a date already taken by a *different* row
  // would make the upsert collide on the one-per-date constraint.
  if (row.id) {
    await studioData.update("daily_messages", row.id, payload);
    return;
  }
  // One message per date, so a new one lands on the day's existing row.
  await studioData.upsert("daily_messages", payload, { onConflict: "date" });
}

export async function deleteDailyMessage(id: string) {
  await studioData.remove("daily_messages", id);
}

const LIVE_KEY = "live_stream";

export async function getLiveSettings(): Promise<LiveSettings> {
  const [row] = await studioData.list<{ value: unknown }>("app_config", {
    where: { key: LIVE_KEY },
    limit: 1,
  });
  const value = (row?.value ?? {}) as Record<string, unknown>;
  return {
    url: typeof value.url === "string" ? value.url : "",
    isLive: Boolean(value.is_live ?? value.isLive),
    title: typeof value.title === "string" ? value.title : "",
  };
}

export async function saveLiveSettings(settings: LiveSettings) {
  await studioData.upsert("app_config", {
    key: LIVE_KEY,
    value: { url: settings.url.trim(), is_live: settings.isLive, title: settings.title.trim() },
  });
}

export async function listMessages(filters: {
  workspace?: string;
  status?: string;
  search?: string;
}) {
  const where: Where = {};
  if (filters.workspace && filters.workspace !== "all") where.workspace = filters.workspace;
  if (filters.status && filters.status !== "all") where.status = filters.status;
  const rows = await studioData.list<ContactMessage>("contact_messages", {
    where,
    order: "-created_at",
    limit: 300,
  });
  const search = filters.search?.trim().toLowerCase();
  if (!search) return rows;
  return rows.filter((row) =>
    `${row.first_name} ${row.last_name} ${row.email} ${row.topic} ${row.branch_name ?? ""} ${row.message}`
      .toLowerCase()
      .includes(search),
  );
}

export async function setMessageStatus(id: string, status: ContactStatus) {
  await studioData.update("contact_messages", id, { status });
}

export async function deleteMessage(id: string) {
  await studioData.remove("contact_messages", id);
}

/** Recent events across workspaces, for the overview. Weekly ones can start long ago. */
export async function listEventSchedule(limit = 80) {
  return studioData.list<EventRow>("events", { order: "-start_time", limit });
}

export async function countNewMessages(workspace: WorkspaceId) {
  return studioData.count("contact_messages", { workspace, status: "new" }).catch(() => null);
}

export async function countRows(
  table: StudioResource,
  filters: Record<string, string>,
  branchIds?: string[],
) {
  const where: Where = { ...filters, ...(branchIds ? { branch_id: branchIds } : {}) };
  return studioData.count(table, where).catch(() => null);
}
