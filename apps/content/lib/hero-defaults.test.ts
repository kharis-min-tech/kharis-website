import { describe, expect, it } from "vitest";
import { HERO_SLIDES } from "../../../shared/hero-media";
import { sectionDefaults } from "./site-contents-defaults";
import { pagesForWorkspace } from "./site-contents-schema";

/**
 * Studio's Hero panel and the hero apps/main renders must be the same list.
 *
 * They were not: Studio carried a hand-copied eight against the site's
 * nineteen. That is a publishing bug rather than a cosmetic one, because
 * `heroSlidesOrFallback` in apps/main swaps the entire fallback out for
 * whatever Studio has saved - so saving the stale panel once would have cut
 * eleven photographs from the live hero, including the one the rail opens
 * on. These tests fail if the two ever come apart again.
 */
describe("home hero defaults", () => {
  const defaults = sectionDefaults("kharis", "home", "hero");

  it("holds every slide the site renders, in order", () => {
    expect(defaults.map((item) => item.url)).toEqual(HERO_SLIDES.map((slide) => slide.src));
  });

  it("keeps each slide's kind, poster and alt text", () => {
    expect(defaults).toEqual(
      HERO_SLIDES.map((slide) => ({
        kind: slide.type,
        url: slide.src,
        posterUrl: slide.type === "video" ? (slide.poster ?? "") : "",
        alt: slide.alt ?? "",
      })),
    );
  });

  it("gives every video a poster, which is all the rail shows of it", () => {
    for (const slide of HERO_SLIDES.filter((s) => s.type === "video")) {
      expect(slide.poster, `${slide.src} has no poster`).toBeTruthy();
    }
  });

  it("does not cap the panel below the slides it ships with", () => {
    const home = pagesForWorkspace("kharis").find((page) => page.id === "home");
    const hero = home?.sections.find((section) => section.id === "hero");
    expect(hero?.maxItems).toBeGreaterThanOrEqual(HERO_SLIDES.length);
  });
});
