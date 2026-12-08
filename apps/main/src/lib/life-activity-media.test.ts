import { describe, expect, it } from "vitest";
import { LIFE_ACTIVITIES, type LifeActivity } from "@/lib/life-activities";
import { liveLifeActivities, withStudioMedia } from "@/lib/life-activity-media";
import type { SiteContents } from "@/lib/site-contents";

/** A Studio document with the given tunnel slots filled. */
function tunnel(filled: Record<string, string>): SiteContents {
  return {
    pages: {
      life: {
        tunnel: {
          items: LIFE_ACTIVITIES.map((activity) => ({
            key: activity.slug,
            url: filled[activity.slug] ?? "",
            alt: "",
            kind: "image" as const,
            posterUrl: "",
          })),
        },
      },
    },
    updatedAt: "",
  } as unknown as SiteContents;
}

const EMPTY = tunnel({});
const PHOTO = "https://images.kharis.org/site-media/site-contents/kharis/life/tunnel/x/one.jpg";

const slugs = (activities: LifeActivity[]) => activities.map((a) => a.slug);

/** An activity this file can rely on being hidden, so the test says what it means. */
const hiddenSlug = LIFE_ACTIVITIES.find((a) => a.hidden && !a.season)!.slug;
const liveSlug = LIFE_ACTIVITIES.find((a) => !a.hidden && !a.season)!.slug;

describe("liveLifeActivities", () => {
  it("leaves out an activity that is still waiting on its photograph", () => {
    expect(slugs(liveLifeActivities(EMPTY))).not.toContain(hiddenSlug);
  });

  it("puts one on the site as soon as Studio has its tunnel photograph", () => {
    const live = liveLifeActivities(tunnel({ [hiddenSlug]: PHOTO }));

    expect(slugs(live)).toContain(hiddenSlug);
    expect(live.find((a) => a.slug === hiddenSlug)?.image).toBe(PHOTO);
  });

  it("keeps it in the list's own order rather than appending it", () => {
    const live = slugs(liveLifeActivities(tunnel({ [hiddenSlug]: PHOTO })));
    const all = slugs(LIFE_ACTIVITIES).filter((slug) => live.includes(slug));

    expect(live).toEqual(all);
  });

  it("drops the placeholder flag too, since the real photograph has arrived", () => {
    const live = liveLifeActivities(tunnel({ [hiddenSlug]: PHOTO }));

    expect(live.find((a) => a.slug === hiddenSlug)?.placeholder).toBeUndefined();
  });

  it("does not change which activities were already live", () => {
    expect(slugs(liveLifeActivities(EMPTY))).toContain(liveSlug);
  });

  it("will not switch on an activity that is out of season", () => {
    const seasonal = LIFE_ACTIVITIES.find((a) => a.season);
    if (!seasonal) return;
    // A season is an editorial decision about the calendar, so a photograph is
    // not an answer to it the way it is an answer to `hidden`.
    const live = liveLifeActivities(tunnel({ [seasonal.slug]: PHOTO }), { christmas: false });

    expect(slugs(live)).not.toContain(seasonal.slug);
  });

  it("shows a seasonal activity when its season is on", () => {
    const seasonal = LIFE_ACTIVITIES.find((a) => a.season && !a.hidden);
    if (!seasonal) return;
    const live = liveLifeActivities(EMPTY, { christmas: true });

    expect(slugs(live)).toContain(seasonal.slug);
  });
});

describe("withStudioMedia", () => {
  it("leaves an untouched activity exactly as the list has it", () => {
    const [first] = LIFE_ACTIVITIES;
    const [merged] = withStudioMedia([first!], EMPTY);

    expect(merged?.image).toBe(first!.image);
    expect(merged?.alt).toBe(first!.alt);
    expect(merged?.hidden).toBe(first!.hidden);
  });

  it("does not lift hidden for an empty slot", () => {
    const activity = LIFE_ACTIVITIES.find((a) => a.slug === hiddenSlug)!;
    const [merged] = withStudioMedia([activity], EMPTY);

    expect(merged?.hidden).toBe(true);
  });
});
