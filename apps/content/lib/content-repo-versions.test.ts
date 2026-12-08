import { beforeEach, describe, expect, it, vi } from "vitest";

const { list, update, updateWhere, upsert } = vi.hoisted(() => ({
  list: vi.fn(),
  update: vi.fn(),
  updateWhere: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("@/lib/studio-data", () => ({ studioData: { list, update, updateWhere, upsert } }));

const { saveDaily, saveDailyMessage, saveEvent, saveNews, saveTestimony, saveVisitor } =
  await import("./content-repo");

const ID = "3f1c2a7e-8b4d-4c1e-9a2b-1d2e3f4a5b6c";
const VERSION = "2026-12-08T01:02:03.123456+00:00";

function event(extra: Record<string, unknown> = {}) {
  return {
    title: "Carol service",
    description: "",
    location: "",
    branchId: "",
    branchName: "",
    startTime: "2026-12-24T18:00:00.000Z",
    endTime: null,
    category: "general" as const,
    recurrence: "none" as const,
    recurrenceDays: [],
    recurrenceUntil: "",
    sites: ["kharis"],
    featured: false,
    imageUrl: "",
    workspace: "kharis" as const,
    ...extra,
  };
}

beforeEach(() => {
  list.mockReset();
  update.mockReset();
  updateWhere.mockReset();
  upsert.mockReset();
  updateWhere.mockResolvedValue(1);
});

describe("saving an existing row", () => {
  it("makes the write conditional on the version the editor read", async () => {
    await saveEvent(event({ id: ID, version: VERSION }));

    const [resource, where, patch] = updateWhere.mock.calls[0]!;
    expect(resource).toBe("events");
    expect(where).toEqual({ id: ID, updated_at: VERSION });
    expect(patch).toMatchObject({ title: "Carol service" });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("leaves the id out of the fields it writes", async () => {
    await saveEvent(event({ id: ID, version: VERSION }));

    expect(updateWhere.mock.calls[0]![2]).not.toHaveProperty("id");
  });

  it("refuses rather than overwrites when the row has moved on", async () => {
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([{ updated_at: "2026-12-08T09:00:00+00:00" }]);

    await expect(saveEvent(event({ id: ID, version: VERSION }))).rejects.toThrow(
      /Someone else saved this event/,
    );
    expect(upsert).not.toHaveBeenCalled();
  });

  it("does the same for announcements, testimonies, visitors and daily entries", async () => {
    await saveNews({ id: ID, version: VERSION, workspace: "kharis", title: "Notice" } as never);
    await saveTestimony({ id: ID, version: VERSION, workspace: "kharis", name: "Ama" } as never);
    await saveVisitor(
      { name: "Kofi", email: "", phone: "", branch_name: "", message: "" },
      ID,
      VERSION,
    );
    await saveDaily({
      id: ID,
      version: VERSION,
      workspace: "app",
      kind: "reading",
      date: "2026-12-24",
      title: "Luke 2",
      body: "",
      reference: "",
    } as never);
    await saveDailyMessage({
      id: ID,
      version: VERSION,
      date: "2026-12-24",
      sermonId: "s-1",
      note: "",
      workspace: "app",
    } as never);

    expect(updateWhere.mock.calls.map((call) => call[0])).toEqual([
      "news",
      "testimonies",
      "visitors",
      "daily_entries",
      "daily_messages",
    ]);
    for (const call of updateWhere.mock.calls) {
      expect(call[1]).toEqual({ id: ID, updated_at: VERSION });
    }
  });
});

describe("saving without a version", () => {
  it("writes a new row plainly", async () => {
    await saveEvent(event());

    expect(updateWhere).not.toHaveBeenCalled();
    expect(upsert.mock.calls[0]![0]).toBe("events");
    expect(upsert.mock.calls[0]![1]).not.toHaveProperty("id");
  });

  it("still saves an existing row, for a database without the version column", async () => {
    // 013_row_versions.sql may not have been applied yet. The studio has to go
    // on working, just without the guarantee.
    await saveEvent(event({ id: ID }));

    expect(updateWhere).not.toHaveBeenCalled();
    expect(upsert.mock.calls[0]![1]).toMatchObject({ id: ID });
  });

  it("updates a daily message by id rather than upserting onto its date", async () => {
    await saveDailyMessage({
      id: ID,
      date: "2026-12-24",
      sermonId: "s-1",
      note: "",
      workspace: "app",
    } as never);

    expect(update.mock.calls[0]![0]).toBe("daily_messages");
    expect(update.mock.calls[0]![1]).toBe(ID);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("upserts a new daily message onto the day it is for", async () => {
    await saveDailyMessage({
      date: "2026-12-24",
      sermonId: "s-1",
      note: "",
      workspace: "app",
    } as never);

    expect(upsert.mock.calls[0]![2]).toEqual({ onConflict: "date" });
  });
});
