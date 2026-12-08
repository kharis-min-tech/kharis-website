import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyContentPlan, type ContentPlan } from "./content-plans";

const { list, upsert, updateWhere } = vi.hoisted(() => ({
  list: vi.fn(),
  upsert: vi.fn(),
  updateWhere: vi.fn(),
}));

vi.mock("@/lib/studio-data", () => ({
  studioData: { list, upsert, updateWhere },
}));

const { deleteContentPlan, saveContentPlan } = await import("./content-plans-repo");

function plan(id: string, title: string): ContentPlan {
  return { ...emptyContentPlan(), id, title };
}

/** The one app_config row holding every plan. */
function row(updatedAt: string, plans: ContentPlan[]) {
  return [{ value: { plans, updatedAt } }];
}

/** The plans written by the nth call, whichever way it was written. */
function written(call: number) {
  const patch = updateWhere.mock.calls[call]?.[2] ?? upsert.mock.calls[call]?.[1];
  return ((patch as { value: { plans: ContentPlan[] } }).value.plans ?? []).map(
    (item) => item.title,
  );
}

beforeEach(() => {
  list.mockReset();
  upsert.mockReset();
  updateWhere.mockReset();
});

describe("saveContentPlan", () => {
  it("keeps the plans it is not editing", async () => {
    list.mockResolvedValue(
      row("2026-12-01T10:00:00.000Z", [plan("a", "Advent"), plan("b", "Lent")]),
    );
    updateWhere.mockResolvedValue(1);

    await saveContentPlan(plan("a", "Advent, revised"));

    expect(written(0)).toEqual(["Advent, revised", "Lent"]);
  });

  it("guards the write with the timestamp it read", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent")]));
    updateWhere.mockResolvedValue(1);

    await saveContentPlan(plan("a", "Advent, revised"));

    const [, where] = updateWhere.mock.calls[0]!;
    expect(where).toMatchObject({ key: "content_plans", updatedAt: "2026-12-01T10:00:00.000Z" });
  });

  it("re-reads and re-applies when someone saved in between", async () => {
    list
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent")]))
      .mockResolvedValueOnce(
        row("2026-12-01T10:05:00.000Z", [plan("a", "Advent"), plan("b", "Added meanwhile")]),
      );
    updateWhere.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

    await saveContentPlan(plan("a", "Advent, revised"));

    // The plan added while this save was in flight survives.
    expect(written(1)).toEqual(["Advent, revised", "Added meanwhile"]);
    expect(updateWhere.mock.calls[1]![1]).toMatchObject({ updatedAt: "2026-12-01T10:05:00.000Z" });
  });

  it("gives up rather than looping forever when it keeps losing the race", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent")]));
    updateWhere.mockResolvedValue(0);

    await expect(saveContentPlan(plan("a", "Advent, revised"))).rejects.toThrow(
      /being saved by someone else/i,
    );
  });

  it("writes plainly when there is no row yet", async () => {
    list.mockResolvedValue([]);

    await saveContentPlan(plan("a", "Advent"));

    expect(updateWhere).not.toHaveBeenCalled();
    expect(upsert.mock.calls[0]![1]).toMatchObject({ key: "content_plans" });
  });

  it("writes plainly when the stored row predates stamping", async () => {
    list.mockResolvedValue(row("", [plan("a", "Advent")]));

    await saveContentPlan(plan("a", "Advent, revised"));

    expect(updateWhere).not.toHaveBeenCalled();
    expect(written(0)).toEqual(["Advent, revised"]);
  });

  it("stamps the store so the next save has something to guard on", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", []));
    updateWhere.mockResolvedValue(1);

    await saveContentPlan(plan("a", "Advent"));

    const [, , patch] = updateWhere.mock.calls[0]!;
    const stamp = (patch as { value: { updatedAt: string } }).value.updatedAt;
    expect(stamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(stamp).not.toBe("2026-12-01T10:00:00.000Z");
  });

  it("reports nothing overwritten when the stored plan is the one it opened", async () => {
    const opened = plan("a", "Advent");
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [opened]));
    updateWhere.mockResolvedValue(1);

    const saved = await saveContentPlan(plan("a", "Advent, revised"), opened);

    expect(saved.overwrote).toBe(false);
  });

  it("reports an overwrite when someone else changed the same plan", async () => {
    const opened = plan("a", "Advent");
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent, theirs")]));
    updateWhere.mockResolvedValue(1);

    const saved = await saveContentPlan(plan("a", "Advent, mine"), opened);

    expect(saved.overwrote).toBe(true);
  });

  it("does not call a plan overwritten just because it was saved before", async () => {
    const opened = { ...plan("a", "Advent"), updatedAt: "2026-11-01T00:00:00.000Z" };
    // The same plan, saved since. Only the stamp moved.
    const stored = { ...opened, updatedAt: "2026-12-01T10:00:00.000Z" };
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [stored]));
    updateWhere.mockResolvedValue(1);

    const saved = await saveContentPlan(plan("a", "Advent, revised"), opened);

    expect(saved.overwrote).toBe(false);
  });

  it("adds a plan that is not stored yet", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent")]));
    updateWhere.mockResolvedValue(1);

    await saveContentPlan(plan("b", "Lent"));

    expect(written(0)).toEqual(["Advent", "Lent"]);
  });
});

describe("deleteContentPlan", () => {
  it("removes one plan and keeps the rest", async () => {
    list.mockResolvedValue(
      row("2026-12-01T10:00:00.000Z", [plan("a", "Advent"), plan("b", "Lent")]),
    );
    updateWhere.mockResolvedValue(1);

    await deleteContentPlan("a");

    expect(written(0)).toEqual(["Lent"]);
  });

  it("does not drop a plan added while the delete was in flight", async () => {
    list
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", [plan("a", "Advent")]))
      .mockResolvedValueOnce(
        row("2026-12-01T10:05:00.000Z", [plan("a", "Advent"), plan("b", "Added meanwhile")]),
      );
    updateWhere.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

    await deleteContentPlan("a");

    expect(written(1)).toEqual(["Added meanwhile"]);
  });
});
