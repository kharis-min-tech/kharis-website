import { describe, expect, it } from "vitest";
import { branchFamily, isKp2Branch } from "./branch-family";

describe("branchFamily", () => {
  it("takes a tagged branch at its word", () => {
    expect(branchFamily({ workspace: "kp2", name: "London" })).toBe("kp2");
    expect(branchFamily({ workspace: "kharis", name: "KP2 London" })).toBe("kharis");
    // Even when every fallback signal says otherwise.
    expect(
      branchFamily({
        workspace: "kharis",
        name: "KP2 Barking",
        slug: "kp2-barking",
        group: "Kharis Phase 2",
      }),
    ).toBe("kharis");
  });

  it("falls back to name, slug or group when the row is undecided", () => {
    for (const workspace of ["general", null, undefined, "nonsense"]) {
      expect(branchFamily({ workspace, name: "KP2 Romford" })).toBe("kp2");
      expect(branchFamily({ workspace, name: "Southampton", slug: "kp2-southampton" })).toBe("kp2");
      expect(branchFamily({ workspace, name: "Barking", group: "Kharis Phase 2" })).toBe("kp2");
      expect(branchFamily({ workspace, name: "Reading", group: "Kharis" })).toBe("kharis");
    }
  });

  it("is the union of the three copies it replaces", () => {
    // main ignored the slug: this row used to show on the main site as well as KP2.
    expect(branchFamily({ workspace: "general", name: "Barking", slug: "kp2-barking" })).toBe(
      "kp2",
    );
    // kp2 ignored a "KP2 ..." name: this row used to show on neither site.
    expect(branchFamily({ workspace: "general", name: "KP2 Manchester", slug: "manchester" })).toBe(
      "kp2",
    );
  });

  it("needs a word boundary after kp2 in a name", () => {
    expect(branchFamily({ name: "KP2X" })).toBe("kharis");
    expect(branchFamily({ name: "KP2" })).toBe("kp2");
    expect(branchFamily({ name: "KP2-Luton" })).toBe("kp2");
  });

  it("treats missing fields as a main Kharis branch", () => {
    expect(branchFamily({})).toBe("kharis");
    expect(branchFamily({ name: null, slug: null, group: null, workspace: null })).toBe("kharis");
  });

  it("isKp2Branch is branchFamily, asked the other way round", () => {
    expect(isKp2Branch({ workspace: "kp2" })).toBe(true);
    expect(isKp2Branch({ workspace: "kharis" })).toBe(false);
    expect(isKp2Branch({ name: "KP2 Romford" })).toBe(true);
  });
});
