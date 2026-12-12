import { describe, expect, it } from "vitest";
import { seedKp2MediaList } from "./site-contents-seeding";

const defaults = ["one", "two", "three"].map((url) => ({
  kind: "image" as const,
  url,
  posterUrl: "",
  alt: url,
}));

describe("KP2 ordered media defaults", () => {
  it("copies every visible image before replacing a later slot", () => {
    const items = seedKp2MediaList({ items: [] }, defaults);
    items[2] = { ...items[2]!, url: "replacement" };
    expect(items.map((item) => item.url)).toEqual(["one", "two", "replacement"]);
    expect(defaults[2]?.url).toBe("three");
  });

  it("does not restore default images into an intentionally emptied list", () => {
    expect(seedKp2MediaList({ items: [], customized: true }, defaults)).toEqual([]);
  });
});
