import { beforeEach, describe, expect, it, vi } from "vitest";

const { list, updateWhere } = vi.hoisted(() => ({ list: vi.fn(), updateWhere: vi.fn() }));

vi.mock("@/lib/studio-data", () => ({ studioData: { list, updateWhere } }));

const { isStaleRowError, updateIfUnchanged, versionOf } = await import("./row-version");

const ID = "3f1c2a7e-8b4d-4c1e-9a2b-1d2e3f4a5b6c";
const VERSION = "2026-12-08T01:02:03.123456+00:00";

beforeEach(() => {
  list.mockReset();
  updateWhere.mockReset();
});

describe("versionOf", () => {
  it("reads the stamp off a row", () => {
    expect(versionOf({ updated_at: VERSION })).toBe(VERSION);
  });

  it("is null for a row that has no stamp yet", () => {
    expect(versionOf({ updated_at: null })).toBeNull();
    expect(versionOf({ updated_at: "" })).toBeNull();
    expect(versionOf({})).toBeNull();
    expect(versionOf(null)).toBeNull();
  });
});

describe("updateIfUnchanged", () => {
  it("sends the id and the version it read as the filter", async () => {
    updateWhere.mockResolvedValue(1);

    await updateIfUnchanged("events", ID, VERSION, { title: "Carols" }, "event");

    expect(updateWhere).toHaveBeenCalledWith(
      "events",
      { id: ID, updated_at: VERSION },
      { title: "Carols" },
    );
    expect(list).not.toHaveBeenCalled();
  });

  it("says someone else saved it when the stored version has moved on", async () => {
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([{ updated_at: "2026-12-08T09:00:00+00:00" }]);

    await expect(
      updateIfUnchanged("events", ID, VERSION, { title: "Carols" }, "event"),
    ).rejects.toThrow(/Someone else saved this event/);
  });

  it("does not claim a clash when the changes were never applied", async () => {
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([{ updated_at: "2026-12-08T09:00:00+00:00" }]);

    await expect(
      updateIfUnchanged("events", ID, VERSION, { title: "Carols" }, "event"),
    ).rejects.toThrow(/theirs are not lost/);
  });

  it("says deleted when the row is gone", async () => {
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([]);

    await expect(
      updateIfUnchanged("news", ID, VERSION, { title: "Notice" }, "announcement"),
    ).rejects.toThrow(/This announcement was deleted/);
  });

  it("says permission when the row is there and unchanged", async () => {
    // Row level security narrows the update to nothing, which reads as 0 rows
    // changed exactly like a stale version does.
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([{ updated_at: VERSION }]);

    await expect(
      updateIfUnchanged("branches", ID, VERSION, { name: "Leeds" }, "branch"),
    ).rejects.toThrow(/don't have permission/);
  });

  it("carries a reason a caller can branch on", async () => {
    updateWhere.mockResolvedValue(0);
    list.mockResolvedValue([]);

    const caught = await updateIfUnchanged("events", ID, VERSION, { title: "x" }, "event").catch(
      (error) => error,
    );
    expect(isStaleRowError(caught)).toBe(true);
    expect(caught.reason).toBe("deleted");
  });

  it("does not treat an ordinary error as a clash", () => {
    expect(isStaleRowError(new Error("network"))).toBe(false);
  });
});
