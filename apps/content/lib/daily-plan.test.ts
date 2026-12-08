import { describe, expect, it } from "vitest";
import {
  addDays,
  buildPlan,
  describePlan,
  planLength,
  segmentLength,
  tidySegment,
  wholeBook,
} from "./daily-plan";

const none = new Set<string>();

describe("segments", () => {
  it("takes a whole book by default", () => {
    expect(wholeBook("Luke")).toEqual({ book: "Luke", from: 1, to: 24 });
    expect(segmentLength(wholeBook("Luke"))).toBe(24);
  });

  it("clamps a range to the chapters the book has", () => {
    expect(tidySegment({ book: "Ruth", from: 1, to: 99 })).toEqual({
      book: "Ruth",
      from: 1,
      to: 4,
    });
  });

  it("orders a range given backwards", () => {
    expect(tidySegment({ book: "Isaiah", from: 66, to: 60 })).toEqual({
      book: "Isaiah",
      from: 60,
      to: 66,
    });
  });

  it("ignores a book that does not exist", () => {
    expect(segmentLength({ book: "Hezekiah", from: 1, to: 5 })).toBe(0);
  });

  it("counts a mixed plan", () => {
    expect(
      planLength([{ book: "Isaiah", from: 60, to: 66 }, wholeBook("Ruth"), wholeBook("Jude")]),
    ).toBe(12);
  });
});

describe("addDays", () => {
  it("crosses a month end", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("crosses a leap day", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("buildPlan", () => {
  it("lays a book out a chapter a day", () => {
    const plan = buildPlan("2026-12-01", [wholeBook("Ruth")], none);
    expect(plan.days.map((day) => `${day.date} ${day.reference}`)).toEqual([
      "2026-12-01 Ruth 1",
      "2026-12-02 Ruth 2",
      "2026-12-03 Ruth 3",
      "2026-12-04 Ruth 4",
    ]);
    expect(plan.endsOn).toBe("2026-12-04");
  });

  it("runs segments end to end in the order given", () => {
    const plan = buildPlan(
      "2026-12-01",
      [{ book: "Isaiah", from: 60, to: 62 }, wholeBook("Jude")],
      none,
    );
    expect(plan.days.map((day) => day.reference)).toEqual([
      "Isaiah 60",
      "Isaiah 61",
      "Isaiah 62",
      "Jude 1",
    ]);
  });

  it("titles each day with its own passage", () => {
    const plan = buildPlan("2026-12-01", [wholeBook("Jude")], none);
    expect(plan.days[0]).toEqual({ date: "2026-12-01", title: "Jude 1", reference: "Jude 1" });
  });

  it("steps over a taken day rather than dropping its chapter", () => {
    const plan = buildPlan("2026-12-01", [wholeBook("Ruth")], new Set(["2026-12-02"]));
    expect(plan.days.map((day) => `${day.date} ${day.reference}`)).toEqual([
      "2026-12-01 Ruth 1",
      "2026-12-03 Ruth 2",
      "2026-12-04 Ruth 3",
      "2026-12-05 Ruth 4",
    ]);
    expect(plan.skipped).toEqual(["2026-12-02"]);
    expect(plan.endsOn).toBe("2026-12-05");
  });

  it("steps over a run of taken days", () => {
    const plan = buildPlan(
      "2026-12-01",
      [wholeBook("Jude")],
      new Set(["2026-12-01", "2026-12-02"]),
    );
    expect(plan.days).toEqual([{ date: "2026-12-03", title: "Jude 1", reference: "Jude 1" }]);
    expect(plan.skipped).toEqual(["2026-12-01", "2026-12-02"]);
  });

  it("reports a taken day once, however many chapters pass it", () => {
    const plan = buildPlan("2026-12-01", [wholeBook("Ruth")], new Set(["2026-12-02"]));
    expect(plan.skipped).toEqual(["2026-12-02"]);
  });

  it("refuses a start date that is not a date", () => {
    expect(buildPlan("not a date", [wholeBook("Ruth")], none)).toEqual({
      days: [],
      skipped: [],
      endsOn: null,
    });
  });

  it("gives nothing for no segments", () => {
    expect(buildPlan("2026-12-01", [], none).days).toEqual([]);
  });
});

describe("describePlan", () => {
  it("describes a clean run", () => {
    expect(describePlan(buildPlan("2026-12-01", [wholeBook("Ruth")], none))).toBe(
      "4 readings from 2026-12-01 to 2026-12-04.",
    );
  });

  it("names the days it stepped over", () => {
    expect(
      describePlan(buildPlan("2026-12-01", [wholeBook("Ruth")], new Set(["2026-12-02"]))),
    ).toBe(
      "4 readings from 2026-12-01 to 2026-12-05, stepping over 1 day that already had a reading.",
    );
  });

  it("has something to say when empty", () => {
    expect(describePlan(buildPlan("2026-12-01", [], none))).toBe("Nothing to schedule yet.");
  });
});
