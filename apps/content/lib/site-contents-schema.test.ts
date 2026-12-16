import { describe, expect, it } from "vitest";
import { LIFE_ACTIVITIES } from "../../../shared/life-activities";
import { EVENT_CHAPTERS, EXTRA_ISSUES } from "../../kp2/components/life-book/data";
import { sectionDefaults, studioMediaUrl } from "./site-contents-defaults";
import { seedKp2MediaList } from "./site-contents-seeding";
import {
  emptyListSlot,
  pagesForWorkspace,
  sectionSlotCount,
  type MediaItem,
  type SectionDef,
} from "./site-contents-schema";

describe("KP2 Life media", () => {
  it("removes Singles Seminar and KP2 Productions while keeping Singles Ball", () => {
    const sections = pagesForWorkspace("kp2").find((page) => page.id === "life")!.sections;
    expect(EXTRA_ISSUES.map((issue) => issue.title)).not.toContain("Singles Seminar");
    expect(EXTRA_ISSUES.map((issue) => issue.title)).not.toContain("KP2 Productions");
    expect(sections.some((section) => section.id.startsWith("issue-singles-ball-"))).toBe(false);
    expect(sections.some((section) => section.id.startsWith("issue-kp2-productions-"))).toBe(false);
    expect(EVENT_CHAPTERS.some((chapter) => chapter.title === "Singles Ball")).toBe(true);
    expect(sections.some((section) => section.id === "event-singles-seminar-gallery")).toBe(true);
  });

  it("exposes every displayed chapter and adventure, with the site's current galleries as defaults", () => {
    const sections = pagesForWorkspace("kp2").find((page) => page.id === "life")!.sections;
    for (const chapter of EVENT_CHAPTERS) {
      for (const part of ["splash", "panels", "video", "gallery"]) {
        expect(sections.some((section) => section.id === `event-${chapter.id}-${part}`)).toBe(true);
      }
      expect(sectionDefaults("kp2", "life", `event-${chapter.id}-splash`)[0]?.url).toBe(
        chapter.splash.src,
      );
      expect(
        sectionDefaults("kp2", "life", `event-${chapter.id}-panels`).map((item) => item.url),
      ).toEqual(chapter.panels.map((photo) => photo.src));
      const video = sectionDefaults("kp2", "life", `event-${chapter.id}-video`);
      expect(video.map((item) => item.url)).toEqual(chapter.video ? [chapter.video.src] : []);
      if (chapter.video) expect(video[0]?.posterUrl).toBe(chapter.video.poster);
      expect(
        sectionDefaults("kp2", "life", `event-${chapter.id}-gallery`).map((item) => item.url),
      ).toEqual(chapter.gallery.map((photo) => photo.src));
    }
    for (const issue of EXTRA_ISSUES) {
      expect(sections.some((section) => section.id === `issue-${issue.id}-cover`)).toBe(true);
      expect(sectionDefaults("kp2", "life", `issue-${issue.id}-cover`)[0]?.url).toBe(
        issue.cover.src,
      );
      expect(
        sectionDefaults("kp2", "life", `issue-${issue.id}-gallery`).map((item) => item.url),
      ).toEqual(issue.gallery.map((photo) => photo.src));
    }
  });

  /* The preview and the saved draft want different things from a default. A
     site-relative `/kp2/assets/...` has to be resolved against the website
     before Studio, served from content.kharis.org, can draw it. But the same
     defaults are what `seedFromDefaults` copies into a draft an editor saves,
     and the origin Studio resolves against is a workers.dev host today and a
     developer's localhost when Studio runs locally. Baking either into
     app_config outlives the environment that produced it, so the split is:
     sectionDefaults passes the website's value through, studioMediaUrl
     resolves it at the sink. */
  it("leaves defaults as the website holds them, and resolves them only for the preview", () => {
    const sections = pagesForWorkspace("kp2").find((page) => page.id === "life")!.sections;
    const defaults = sections.flatMap((section) => sectionDefaults("kp2", "life", section.id));
    expect(defaults.length).toBeGreaterThan(0);
    for (const item of defaults) {
      for (const url of [item.url, item.posterUrl]) {
        if (!url) continue;
        /* Every Life file is on the CDN as of the R2 migration, so nothing is
           site-relative today. `publicAsset` still falls back to `/kp2/...`
           for a path with no manifest entry, though, so the next picture
           added before it is migrated lands back in that shape. Accept both,
           and hold the rule that matters: whatever the website says, the
           preview can draw it and the draft never sees Studio's origin. */
        expect(url).toMatch(/^(https?:\/\/|\/kp2\/)/);
        expect(studioMediaUrl("kp2", url)).toMatch(/^https?:\/\//);
      }
    }
  });

  it("never seeds a draft with a Studio-resolved address", () => {
    const sections = pagesForWorkspace("kp2").find((page) => page.id === "life")!.sections;
    for (const section of sections) {
      if (!section.seedFromDefaults) continue;
      const seeded = seedKp2MediaList(emptyListSlot(), sectionDefaults("kp2", "life", section.id));
      for (const item of seeded) {
        for (const url of [item.url, item.posterUrl]) {
          if (!url) continue;
          expect(url).not.toContain("workers.dev");
          expect(url).not.toContain("localhost");
        }
      }
    }
  });

  it("keeps media slots for stories that are not currently displayed", () => {
    const sections = pagesForWorkspace("kp2").find((page) => page.id === "life")!.sections;
    for (const id of [
      "event-fun-day-gallery",
      "issue-bible-speak-gallery",
      "issue-serve-gallery",
    ]) {
      expect(sections.find((section) => section.id === id)?.label).toContain(
        "not currently displayed",
      );
    }
  });
});

describe("emptying a list", () => {
  /* `customized` has exactly one reader: `lifeBookMedia`, on the KP2 Life
     page. Every other website reader takes its defaults positionally, so a
     section that claimed emptiness anywhere else would show the editor a
     cleared band the site still fills. Pin the set rather than trust that the
     next person reads the field's doc comment. */
  it("is offered only on the one page whose website reader honours it", () => {
    const offering = (["kharis", "kp2"] as const).flatMap((workspace) =>
      pagesForWorkspace(workspace).flatMap((page) =>
        page.sections
          .filter((section) => section.allowEmptyOverride)
          .map(() => `${workspace}/${page.id}`),
      ),
    );
    expect([...new Set(offering)]).toEqual(["kp2/life"]);
    expect(offering.length).toBeGreaterThan(1);
  });
});

function lifeSections(): SectionDef[] {
  const life = pagesForWorkspace("kharis").find((page) => page.id === "life");
  if (!life) throw new Error("Kharis has no Life page");
  return life.sections;
}

const tunnel = () => {
  const section = lifeSections().find((s) => s.id === "tunnel");
  if (!section) throw new Error("no tunnel section");
  return section;
};

describe("Life activity slots", () => {
  it("gives the tunnel one named slot per activity, keyed by slug", () => {
    const section = tunnel();
    expect(section.kind).toBe("fixedList");
    expect(section.items?.map((item) => item.key)).toEqual(
      LIFE_ACTIVITIES.map((activity) => activity.slug),
    );
  });

  it("includes hidden and seasonal activities, so their media can be prepared", () => {
    const hidden = LIFE_ACTIVITIES.filter((activity) => activity.hidden);
    expect(hidden.length).toBeGreaterThan(0);
    const keys = tunnel().items?.map((item) => item.key) ?? [];
    for (const activity of hidden) expect(keys).toContain(activity.slug);
  });

  it("gives every activity its own gallery section", () => {
    const ids = lifeSections().map((section) => section.id);
    for (const activity of LIFE_ACTIVITIES) {
      expect(ids).toContain(`gallery:${activity.slug}`);
    }
  });

  it("sizes a keyed section by its declared slots, not itemCount", () => {
    // itemCount is unset on generated sections; sizing by it would empty them.
    expect(tunnel().itemCount).toBeUndefined();
    expect(sectionSlotCount(tunnel())).toBe(LIFE_ACTIVITIES.length);
  });

  it("seeds empty slots with their keys", () => {
    const section = tunnel();
    const slot = emptyListSlot(sectionSlotCount(section), true, section.items);
    expect(slot.items.map((item) => item.key)).toEqual(
      LIFE_ACTIVITIES.map((activity) => activity.slug),
    );
  });
});

describe("why the slots are keyed rather than numbered", () => {
  /**
   * /life renders only the active activities, so the list the site walks is
   * shorter than the list Studio edits - and which entries are missing moves
   * whenever a `hidden` or `season` flag does. Matching on position silently
   * hands a photograph to the wrong activity; matching on the key does not.
   */
  const saved: MediaItem[] = LIFE_ACTIVITIES.map((activity) => ({
    kind: "image",
    url: `https://images.kharis.org/${activity.slug}.jpg`,
    posterUrl: "",
    alt: activity.title,
    key: activity.slug,
  }));

  it("follows the right activity when an earlier one is switched on", () => {
    const active = LIFE_ACTIVITIES.filter((a) => !a.hidden && !a.season);
    const target = active[active.length - 1];

    // One hidden activity earlier in the list comes back.
    const revealed = LIFE_ACTIVITIES.filter(
      (a) => (!a.hidden && !a.season) || a.slug === LIFE_ACTIVITIES.find((x) => x.hidden)?.slug,
    );

    const byKey = revealed.find((a) => a.slug === target.slug);
    expect(saved.find((item) => item.key === byKey?.slug)?.url).toBe(
      `https://images.kharis.org/${target.slug}.jpg`,
    );

    // The positional reading drifts by exactly the entries that reappeared.
    const beforeIndex = active.findIndex((a) => a.slug === target.slug);
    const afterIndex = revealed.findIndex((a) => a.slug === target.slug);
    expect(afterIndex).not.toBe(beforeIndex);
  });

  it("is unaffected by the list being reordered", () => {
    const reversed = [...LIFE_ACTIVITIES].reverse();
    for (const activity of reversed) {
      expect(saved.find((item) => item.key === activity.slug)?.alt).toBe(activity.title);
    }
  });
});
