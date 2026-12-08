import { describe, expect, it } from "vitest";
import { activeLifeActivities, LIFE_ACTIVITIES, type LifeActivity } from "@/lib/life-activities";
import { allWorks, galleryWorks } from "@/lib/life-gallery";

const slugs = (works: { activity: LifeActivity }[]) => works.map((work) => work.activity.slug);
const active = activeLifeActivities();

describe("the rail and the list", () => {
  it("hang exactly the same activities", () => {
    expect([...slugs(galleryWorks(active))].sort()).toEqual([...slugs(allWorks(active))].sort());
  });

  it("leave nothing active off the rail", () => {
    expect(slugs(galleryWorks(active))).toHaveLength(active.length);
  });

  it("hang each activity once", () => {
    const rail = slugs(galleryWorks(active));
    expect(new Set(rail).size).toBe(rail.length);
  });

  it("do not put an inactive activity on either", () => {
    const hidden = LIFE_ACTIVITIES.filter((a) => a.hidden).map((a) => a.slug);
    if (!hidden.length) return;
    expect(slugs(galleryWorks(active))).not.toEqual(expect.arrayContaining(hidden));
  });
});

describe("the order the corridor opens in", () => {
  it("starts with baptism, which is the opening the rail was built around", () => {
    expect(slugs(galleryWorks(active))[0]).toBe("baptism");
  });

  it("closes up rather than leaving a gap when a named one is inactive", () => {
    // Sports Day is named in the opening order. Take it out and the rail is
    // one shorter, with everything after it moved up, not a hole.
    const without = active.filter((a) => a.slug !== "sports-day");
    const rail = slugs(galleryWorks(without));

    expect(rail).not.toContain("sports-day");
    expect(rail).toHaveLength(without.length);
  });

  it("hangs an activity nobody named, after the ones that are", () => {
    const rail = slugs(galleryWorks(active));
    // Innovation Project is not in the opening order, so it follows it.
    expect(rail).toContain("innovation-project");
    expect(rail.indexOf("innovation-project")).toBeGreaterThan(rail.indexOf("baptism"));
  });

  it("is a different order from the list, which is the point of having two", () => {
    expect(slugs(galleryWorks(active))).not.toEqual(slugs(allWorks(active)));
  });

  it("copes with a church that has only one activity", () => {
    const one = active.slice(0, 1);
    expect(slugs(galleryWorks(one))).toEqual(slugs(allWorks(one)));
  });

  it("copes with none", () => {
    expect(galleryWorks([])).toEqual([]);
  });
});
