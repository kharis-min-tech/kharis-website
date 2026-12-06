import { describe, expect, it, vi } from "vitest";

const { sectionDefaults } = vi.hoisted(() => ({ sectionDefaults: vi.fn() }));

vi.mock("./site-contents-defaults", () => ({ sectionDefaults }));

const { fillSummary, pageFill, sectionFill } = await import("./site-contents-fill");

type Section = Parameters<typeof sectionFill>[2];

function picture(url: string) {
  return { kind: "image" as const, url, posterUrl: "", alt: "" };
}

function item(url: string) {
  return { kind: "image" as const, url, posterUrl: "", alt: "" };
}

describe("sectionFill", () => {
  it("counts a single slot the studio filled", () => {
    sectionDefaults.mockReturnValue([picture("https://images/default.jpg")]);
    const section = { id: "cover", label: "Cover", hint: "", kind: "single" } as Section;
    expect(
      sectionFill("kharis", "about", section, { url: "https://images/mine.jpg", alt: "" }),
    ).toEqual({ slots: 1, filled: 1, usingDefault: 0, empty: 0 });
  });

  it("counts a single slot falling back to the site's own picture", () => {
    sectionDefaults.mockReturnValue([picture("https://images/default.jpg")]);
    const section = { id: "cover", label: "Cover", hint: "", kind: "single" } as Section;
    expect(sectionFill("kharis", "about", section, { url: "", alt: "" })).toEqual({
      slots: 1,
      filled: 0,
      usingDefault: 1,
      empty: 0,
    });
  });

  it("calls a slot empty only when the site has no default either", () => {
    sectionDefaults.mockReturnValue([]);
    const section = { id: "cover", label: "Cover", hint: "", kind: "single" } as Section;
    expect(sectionFill("kharis", "about", section, null)).toEqual({
      slots: 1,
      filled: 0,
      usingDefault: 0,
      empty: 1,
    });
  });

  /**
   * The point of a fixed list: its slots exist before anything is saved, so an
   * unfilled one is visible rather than absent. Counting only what was saved
   * would report a page with nothing on it as complete.
   */
  it("keeps a fixed list's declared slots when nothing is saved", () => {
    sectionDefaults.mockReturnValue([picture("https://images/a.jpg")]);
    const section = {
      id: "testimonies",
      label: "Testimonies",
      hint: "",
      kind: "fixedList",
      itemCount: 4,
    } as Section;
    expect(sectionFill("kharis", "home", section, null)).toEqual({
      slots: 4,
      filled: 0,
      usingDefault: 1,
      empty: 3,
    });
  });

  it("splits a fixed list across saved, default and empty", () => {
    sectionDefaults.mockReturnValue([
      picture("https://images/a.jpg"),
      picture("https://images/b.jpg"),
    ]);
    const section = {
      id: "testimonies",
      label: "Testimonies",
      hint: "",
      kind: "fixedList",
      items: [
        { key: "one", label: "One" },
        { key: "two", label: "Two" },
        { key: "three", label: "Three" },
      ],
    } as Section;
    const value = { items: [item("https://images/mine.jpg"), item(""), item("")] };
    expect(sectionFill("kharis", "home", section, value)).toEqual({
      slots: 3,
      filled: 1,
      usingDefault: 1,
      empty: 1,
    });
  });

  it("sizes an ordered list by what is in it", () => {
    sectionDefaults.mockReturnValue([]);
    const section = { id: "slides", label: "Slides", hint: "", kind: "orderedList" } as Section;
    const value = { items: [item("https://images/one.jpg"), item("https://images/two.jpg")] };
    expect(sectionFill("kharis", "home", section, value)).toEqual({
      slots: 2,
      filled: 2,
      usingDefault: 0,
      empty: 0,
    });
  });

  it("ignores a section that is not editable yet", () => {
    sectionDefaults.mockReturnValue([]);
    const section = { id: "later", label: "Later", hint: "", kind: "deferred" } as Section;
    expect(sectionFill("kharis", "home", section, null)).toEqual({
      slots: 0,
      filled: 0,
      usingDefault: 0,
      empty: 0,
    });
  });
});

describe("pageFill", () => {
  it("adds its sections up", () => {
    sectionDefaults.mockImplementation((_workspace, _page, sectionId) =>
      sectionId === "cover" ? [picture("https://images/cover.jpg")] : [],
    );
    const page = {
      id: "about",
      label: "About",
      hint: "",
      sections: [
        { id: "cover", label: "Cover", hint: "", kind: "single" },
        { id: "portraits", label: "Portraits", hint: "", kind: "fixedList", itemCount: 2 },
        { id: "later", label: "Later", hint: "", kind: "deferred" },
      ],
    } as Parameters<typeof pageFill>[1];
    expect(
      pageFill("kharis", page, { portraits: { items: [item("https://images/p.jpg")] } }),
    ).toEqual({ slots: 3, filled: 1, usingDefault: 1, empty: 1 });
  });
});

describe("fillSummary", () => {
  it("says what is there, and where it came from", () => {
    expect(fillSummary({ slots: 14, filled: 10, usingDefault: 4, empty: 0 })).toBe(
      "14 pictures · 4 from the site",
    );
  });

  it("leaves the default count out when there is none", () => {
    expect(fillSummary({ slots: 1, filled: 1, usingDefault: 0, empty: 0 })).toBe("1 picture");
  });

  it("says so when a page has no slots at all", () => {
    expect(fillSummary({ slots: 0, filled: 0, usingDefault: 0, empty: 0 })).toBe(
      "Nothing to change yet",
    );
  });
});
