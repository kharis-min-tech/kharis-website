import { describe, expect, it } from "vitest";
import { dueForRefresh, REFRESH_GAP_MS } from "./refresh-when-visible";

describe("dueForRefresh", () => {
  const loaded = 1_000_000;

  it("does not refetch for a tab switched away and back in a second", () => {
    expect(dueForRefresh(loaded, loaded + 1_000)).toBe(false);
  });

  it("refetches once the gap has passed", () => {
    expect(dueForRefresh(loaded, loaded + REFRESH_GAP_MS)).toBe(true);
    expect(dueForRefresh(loaded, loaded + 60_000)).toBe(true);
  });

  it("treats the boundary as due, so a tab is never stuck just under it", () => {
    expect(dueForRefresh(loaded, loaded + REFRESH_GAP_MS - 1)).toBe(false);
    expect(dueForRefresh(loaded, loaded + REFRESH_GAP_MS)).toBe(true);
  });

  it("takes a gap of its own", () => {
    expect(dueForRefresh(loaded, loaded + 5_000, 1_000)).toBe(true);
    expect(dueForRefresh(loaded, loaded + 500, 1_000)).toBe(false);
  });

  it("does not refetch when the clock has gone backwards", () => {
    expect(dueForRefresh(loaded, loaded - 60_000)).toBe(false);
  });
});
