import { describe, expect, it } from "vitest";
import { seedKp2MediaList, slotStripCount } from "./site-contents-seeding";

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

  it("does not show default thumbnails when a gallery is intentionally empty", () => {
    const gallery = { id: "gallery", label: "Gallery", hint: "", kind: "orderedList" as const };
    expect(slotStripCount(gallery, { items: [], customized: true }, 3)).toBe(0);
    expect(slotStripCount(gallery, { items: [] }, 3)).toBe(3);
  });
});
