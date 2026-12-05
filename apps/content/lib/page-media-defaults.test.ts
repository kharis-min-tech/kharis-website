import { describe, expect, it } from "vitest";
import { DEPARTMENT_PAGES } from "../../../shared/department-pages";
import { QUIZ_SLIDESHOW_IMAGES } from "../../../shared/quiz-slideshow";
import { GLOBE_COUNTRY_PHOTOS } from "../../../shared/globe-country-photos";
import { sectionDefaults } from "./site-contents-defaults";
import { pagesForWorkspace, sectionSlotCount, type SectionDef } from "./site-contents-schema";

function section(pageId: string, sectionId: string): SectionDef {
  const page = pagesForWorkspace("kharis").find((p) => p.id === pageId);
  const found = page?.sections.find((s) => s.id === sectionId);
  if (!found) throw new Error(`no ${pageId}/${sectionId} section`);
  return found;
}

/**
 * Both of these were unreachable from Studio until now - the quiz page had
 * no wiring at all, and Life offered only the band behind the department
 * cards, not the cards. Generating the panels from the lists the site
 * renders is what keeps them honest; these tests are what keep them
 * generated.
 */
describe("department photographs", () => {
  it("gives every department a slot, keyed on its slug", () => {
    const def = section("life", "departments");
    expect(def.items?.map((item) => item.key)).toEqual(DEPARTMENT_PAGES.map((d) => d.slug));
    expect(def.items?.map((item) => item.label)).toEqual(DEPARTMENT_PAGES.map((d) => d.title));
  });

  it("defaults to the photograph each department already shows", () => {
    expect(sectionDefaults("kharis", "life", "departments").map((item) => item.url)).toEqual(
      DEPARTMENT_PAGES.map((d) => d.image),
    );
  });

  it("sizes the panel from the list, not a hardcoded count", () => {
    expect(sectionSlotCount(section("life", "departments"))).toBe(DEPARTMENT_PAGES.length);
  });
});

describe("quiz slideshow", () => {
  it("holds every slide the page crossfades, in order", () => {
    expect(sectionDefaults("kharis", "quiz", "slideshow").map((item) => item.url)).toEqual(
      QUIZ_SLIDESHOW_IMAGES.map((slide) => slide.src),
    );
  });

  it("carries each slide's alt text", () => {
    expect(sectionDefaults("kharis", "quiz", "slideshow").map((item) => item.alt)).toEqual(
      QUIZ_SLIDESHOW_IMAGES.map((slide) => slide.alt),
    );
  });

  it("does not cap the panel below the slides it ships with", () => {
    expect(section("quiz", "slideshow").maxItems).toBeGreaterThanOrEqual(
      QUIZ_SLIDESHOW_IMAGES.length,
    );
  });
});

describe("globe country photographs", () => {
  it("gives every country a slot, keyed on the name the globe groups by", () => {
    const def = section("locations", "countryPhotos");
    expect(def.items?.map((item) => item.key)).toEqual(
      GLOBE_COUNTRY_PHOTOS.map((entry) => entry.country),
    );
  });

  it("defaults to the landmark each marker already shows", () => {
    expect(sectionDefaults("kharis", "locations", "countryPhotos").map((item) => item.url)).toEqual(
      GLOBE_COUNTRY_PHOTOS.map((entry) => entry.photo),
    );
  });

  /* The key is a country name from the branch data, not a slug. If one is
     ever spelt differently from what the globe groups by, the slot silently
     stops reaching its marker - which is the one way this can break. */
  it("keys on names the branch data actually uses", () => {
    expect(GLOBE_COUNTRY_PHOTOS.map((entry) => entry.country)).toEqual([
      "United Kingdom",
      "Ghana",
      "Sierra Leone",
    ]);
  });
});
