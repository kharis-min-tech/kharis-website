import { describe, expect, it } from "vitest";
import {
  SPOTLIGHT_PRESETS,
  applyDefaultSpotlightPreset,
  applySpotlightPreset,
  classifyRedirectUrl,
  cleanSpotlightCampaign,
  detectVideoSource,
  extractSpotlightPreset,
  formatLocalDateKey,
  isSpotlightActive,
  isSpotlightDateActive,
  parseDateKey,
  parseSpotlightCampaign,
  parseSpotlightSavedPresets,
  resolveSpotlightMedia,
  spotlightDismissKey,
} from "./spotlight";

describe("parseDateKey and formatLocalDateKey", () => {
  it("validates real YYYY-MM-DD and ISO date prefixes", () => {
    expect(parseDateKey("2026-12-06")).toBe("2026-12-06");
    expect(parseDateKey("2026-12-31T23:59:00Z")).toBe("2026-12-31");
    expect(parseDateKey("2026-02-30")).toBeNull();
    expect(parseDateKey("not-a-date")).toBeNull();
  });

  it("formats local dates cleanly", () => {
    expect(formatLocalDateKey(new Date(2026, 11, 6, 18, 0))).toBe("2026-12-06");
  });
});

describe("isSpotlightDateActive and isSpotlightActive", () => {
  const base = {
    ...SPOTLIGHT_PRESETS.christmas,
    startDate: "2026-12-01",
    endDate: "2026-12-26",
  };

  it("includes both startDate and endDate boundaries", () => {
    expect(isSpotlightDateActive(base, new Date(2026, 10, 30, 23, 59))).toBe(false);
    expect(isSpotlightDateActive(base, new Date(2026, 11, 1, 0, 0))).toBe(true);
    expect(isSpotlightDateActive(base, new Date(2026, 11, 26, 23, 59))).toBe(true);
    expect(isSpotlightDateActive(base, new Date(2026, 11, 27, 0, 0))).toBe(false);
  });

  it("returns false for reversed or invalid dates", () => {
    expect(
      isSpotlightDateActive(
        { startDate: "2026-12-26", endDate: "2026-12-01" },
        new Date(2026, 11, 10),
      ),
    ).toBe(false);
    expect(
      isSpotlightDateActive({ startDate: "", endDate: "2026-12-26" }, new Date(2026, 11, 10)),
    ).toBe(false);
  });

  it("checks isEnabled as well as dates and title", () => {
    const now = new Date(2026, 11, 10);
    expect(isSpotlightActive({ ...base, isEnabled: true }, now)).toBe(true);
    expect(isSpotlightActive({ ...base, isEnabled: false }, now)).toBe(false);
    expect(isSpotlightActive({ ...base, title: "   " }, now)).toBe(false);
    expect(isSpotlightActive(null, now)).toBe(false);
  });
});

describe("parseSpotlightCampaign and cleanSpotlightCampaign", () => {
  it("parses valid config objects and falls back safely", () => {
    const parsed = parseSpotlightCampaign({
      id: "  carol-2026 ",
      isEnabled: true,
      theme: "christmas",
      mediaType: "video",
      mediaUrl: " https://images.kharis.org/carol.mp4 ",
      pillLabel: " Carol Service ",
      dateBadge: " 20 Dec ",
      title: " Christmas Carols ",
      subtitle: " Join us ",
      ctaText: " Visit ",
      redirectUrl: " /locations ",
      startDate: "2026-12-01",
      endDate: "2026-12-26",
      eyebrow: " Christmas Edition ",
      bodyHeading: " From the Kharis Family ",
      body: " Warm welcome ",
      details: [{ label: "Date", value: "20 Dec" }],
      highlights: [{ time: "6:00 PM", title: "Carols", detail: "Live choir" }],
      closingHeading: " Join Us This Season ",
      closingNote: " See you there ",
      closingCtaText: " Find a Branch ",
      closingRedirectUrl: " /locations ",
    });

    expect(parsed).toEqual({
      id: "carol-2026",
      isEnabled: true,
      theme: "christmas",
      mediaType: "video",
      mediaUrl: "https://images.kharis.org/carol.mp4",
      pillLabel: "Carol Service",
      dateBadge: "20 Dec",
      title: "Christmas Carols",
      subtitle: "Join us",
      ctaText: "Visit",
      redirectUrl: "/locations",
      startDate: "2026-12-01",
      endDate: "2026-12-26",
      eyebrow: "Christmas Edition",
      bodyHeading: "From the Kharis Family",
      body: "Warm welcome",
      details: [{ label: "Date", value: "20 Dec" }],
      highlights: [{ time: "6:00 PM", title: "Carols", detail: "Live choir" }],
      closingHeading: "Join Us This Season",
      closingNote: "See you there",
      closingCtaText: "Find a Branch",
      closingRedirectUrl: "/locations",
    });
  });

  it("keeps cleared body, details, and highlights explicitly empty", () => {
    const cleaned = cleanSpotlightCampaign({
      ...SPOTLIGHT_PRESETS.christmas,
      body: "   ",
      details: [],
      highlights: [],
      closingNote: "",
    });
    expect(cleaned.body).toBe("");
    expect(cleaned.details).toEqual([]);
    expect(cleaned.highlights).toEqual([]);
    expect(cleaned.closingNote).toBe("");
  });

  it("supports up to 4 mixed media items and syncs primary mediaType/mediaUrl", () => {
    const cleaned = cleanSpotlightCampaign({
      ...SPOTLIGHT_PRESETS.nye,
      media: [
        { kind: "video", url: " https://images.kharis.org/nye.mp4 ", label: " New Year Video " },
        { kind: "poster", url: "https://images.kharis.org/year.jpg", label: "2027 Declaration" },
        { kind: "poster", url: "https://images.kharis.org/jan.jpg", label: "January" },
        { kind: "poster", url: "https://images.kharis.org/extra.jpg" },
        { kind: "poster", url: "https://images.kharis.org/overflow.jpg" },
      ],
    });
    expect(cleaned.media).toHaveLength(4);
    expect(cleaned.mediaType).toBe("video");
    expect(cleaned.mediaUrl).toBe("https://images.kharis.org/nye.mp4");
    expect(cleaned.media?.[0]).toEqual({
      kind: "video",
      url: "https://images.kharis.org/nye.mp4",
      label: "New Year Video",
    });
    expect(resolveSpotlightMedia(cleaned)).toHaveLength(4);
    expect(
      resolveSpotlightMedia({
        mediaType: "poster",
        mediaUrl: "https://images.kharis.org/legacy.jpg",
      }),
    ).toEqual([{ kind: "poster", url: "https://images.kharis.org/legacy.jpg" }]);

    const parsed = parseSpotlightCampaign({
      id: "multi",
      title: "Multi",
      media: [
        { kind: "poster", url: "https://images.kharis.org/1.jpg", label: " One " },
        { kind: "video", url: "https://images.kharis.org/2.mp4" },
        { kind: "poster", url: "   " },
        { kind: "poster", url: "https://images.kharis.org/3.jpg" },
        { kind: "poster", url: "https://images.kharis.org/4.jpg" },
        { kind: "poster", url: "https://images.kharis.org/5.jpg" },
      ],
    });
    expect(parsed?.media).toEqual([
      { kind: "poster", url: "https://images.kharis.org/1.jpg", label: "One" },
      { kind: "video", url: "https://images.kharis.org/2.mp4" },
      { kind: "poster", url: "https://images.kharis.org/3.jpg" },
      { kind: "poster", url: "https://images.kharis.org/4.jpg" },
    ]);
  });

  it("returns null when missing or empty", () => {
    expect(parseSpotlightCampaign(null)).toBeNull();
    expect(parseSpotlightCampaign({})).toBeNull();
  });

  it("derives an id slug from title when id is empty", () => {
    const cleaned = cleanSpotlightCampaign({
      ...SPOTLIGHT_PRESETS.announcement,
      id: "   ",
      title: "Grace & Glory 2026!",
    });
    expect(cleaned.id).toBe("grace-glory-2026");
  });

  it("preserves partial detail and highlight rows while omitting completely blank ones", () => {
    const cleaned = cleanSpotlightCampaign({
      ...SPOTLIGHT_PRESETS.christmas,
      details: [
        { label: "Venue", value: "Main Hall" },
        { label: "Dress code", value: "   " },
        { label: " ", value: " " },
      ],
      highlights: [
        { time: "6:00 PM", title: "   ", detail: "Doors open" },
        { time: "", title: "", detail: "" },
      ],
    });
    expect(cleaned.details).toEqual([
      { label: "Venue", value: "Main Hall" },
      { label: "Dress code", value: "" },
    ]);
    expect(cleaned.highlights).toEqual([{ time: "6:00 PM", title: "", detail: "Doors open" }]);
  });

  it("scopes sessionStorage dismiss key by campaign id", () => {
    expect(spotlightDismissKey("nye-2026")).toBe("kharis:spotlight:dismissed:nye-2026");
  });
});

describe("classifyRedirectUrl", () => {
  it("handles internal routes, safe external URLs, and blocks unsafe schemes", () => {
    expect(classifyRedirectUrl("/events/christmas-carol-service")).toEqual({
      kind: "internal",
      href: "/events/christmas-carol-service",
    });
    expect(classifyRedirectUrl("https://kharis.org/give")).toEqual({
      kind: "external",
      href: "https://kharis.org/give",
    });
    expect(classifyRedirectUrl("//evil.example")).toEqual({ kind: "none", href: "" });
    expect(classifyRedirectUrl("/\\evil.example")).toEqual({ kind: "none", href: "" });
    expect(classifyRedirectUrl("javascript:alert(1)")).toEqual({ kind: "none", href: "" });
    expect(classifyRedirectUrl("")).toEqual({ kind: "none", href: "" });
  });
});

describe("detectVideoSource", () => {
  it("recognizes YouTube, Vimeo, direct video URLs, and empty values", () => {
    expect(detectVideoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({
      kind: "youtube",
      src: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1",
    });
    expect(detectVideoSource("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      kind: "youtube",
      src: "https://youtu.be/dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1",
    });
    expect(detectVideoSource("https://vimeo.com/123456789")).toEqual({
      kind: "vimeo",
      src: "https://vimeo.com/123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?dnt=1",
    });
    expect(detectVideoSource("https://images.kharis.org/videos/crossover.mp4")).toEqual({
      kind: "direct",
      src: "https://images.kharis.org/videos/crossover.mp4",
    });
    expect(detectVideoSource("//evil.example/video.mp4")).toEqual({ kind: "none", src: "" });
    expect(detectVideoSource("/\\evil.example/video.mp4")).toEqual({ kind: "none", src: "" });
    expect(detectVideoSource("javascript:alert(1)")).toEqual({ kind: "none", src: "" });
    expect(detectVideoSource("")).toEqual({ kind: "none", src: "" });
  });
});

describe("spotlight saved presets", () => {
  it("extracts only the reusable theme fields (title, media, message, closing note)", () => {
    const snapshot = extractSpotlightPreset(
      {
        ...SPOTLIGHT_PRESETS.christmas,
        title: "My Custom Christmas",
        media: [{ kind: "video", url: "https://images.kharis.org/xmas.mp4", label: "Carol" }],
        bodyHeading: "From Pastor",
        body: "Merry Christmas family!",
        closingHeading: "Fellowship with us",
        closingNote: "See you Sunday.",
      },
      "2026-12-20T12:00:00.000Z",
      true,
    );

    expect(snapshot).toEqual({
      theme: "christmas",
      title: "My Custom Christmas",
      media: [{ kind: "video", url: "https://images.kharis.org/xmas.mp4", label: "Carol" }],
      bodyHeading: "From Pastor",
      body: "Merry Christmas family!",
      closingHeading: "Fellowship with us",
      closingNote: "See you Sunday.",
      mascotChristmasHat: true,
      savedAt: "2026-12-20T12:00:00.000Z",
    });

    // Custom theme is not stored as a preset slot.
    expect(extractSpotlightPreset({ ...SPOTLIGHT_PRESETS.christmas, theme: "custom" })).toBeNull();
  });

  it("applies a saved theme while keeping dates, toggle, links, and extra blocks untouched", () => {
    const parsed = parseSpotlightSavedPresets({
      christmas: {
        title: "Saved Christmas",
        media: [{ kind: "poster", url: "https://images.kharis.org/xmas.jpg" }],
        bodyHeading: "From Pastor",
        body: "Welcome home.",
        closingHeading: "Fellowship with us",
        closingNote: "Join us at 6 PM.",
        savedAt: "2026-12-20T12:00:00.000Z",
      },
    });

    const applied = applySpotlightPreset(
      {
        ...SPOTLIGHT_PRESETS.nye,
        id: "nye-2027",
        isEnabled: true,
        startDate: "2026-12-27",
        endDate: "2027-01-02",
        dateBadge: "31 Dec",
        redirectUrl: "https://youtube.com/live/nye",
        closingRedirectUrl: "/branches",
        details: [{ label: "Doors", value: "9 PM" }],
        highlights: [],
      },
      parsed.christmas!,
    );

    expect(applied.theme).toBe("christmas");
    expect(applied.title).toBe("Saved Christmas");
    expect(applied.id).toBe("saved-christmas");
    expect(applied.mediaUrl).toBe("https://images.kharis.org/xmas.jpg");
    expect(applied.bodyHeading).toBe("From Pastor");
    expect(applied.body).toBe("Welcome home.");
    expect(applied.closingHeading).toBe("Fellowship with us");
    expect(applied.closingNote).toBe("Join us at 6 PM.");
    // Untouched fields:
    expect(applied.isEnabled).toBe(true);
    expect(applied.startDate).toBe("2026-12-27");
    expect(applied.endDate).toBe("2027-01-02");
    expect(applied.dateBadge).toBe("31 Dec");
    expect(applied.redirectUrl).toBe("https://youtube.com/live/nye");
    expect(applied.closingRedirectUrl).toBe("/branches");
    expect(applied.details).toEqual([{ label: "Doors", value: "9 PM" }]);
  });

  it("resets to clean default preset without clearing dates, toggle, or links", () => {
    const reset = applyDefaultSpotlightPreset(
      {
        ...SPOTLIGHT_PRESETS.nye,
        isEnabled: true,
        startDate: "2026-12-27",
        endDate: "2027-01-02",
        mediaUrl: "https://images.kharis.org/old-xmas.mp4",
        media: [{ kind: "video", url: "https://images.kharis.org/old-xmas.mp4" }],
        redirectUrl: "https://youtube.com/custom",
        details: [{ label: "Old", value: "Row" }],
        highlights: [{ time: "6 PM", title: "Old", detail: "Item" }],
      },
      SPOTLIGHT_PRESETS.christmas,
    );

    expect(reset.theme).toBe("christmas");
    expect(reset.title).toBe(SPOTLIGHT_PRESETS.christmas.title);
    expect(reset.media).toEqual([]);
    expect(reset.mediaUrl).toBe("");
    expect(reset.details).toEqual([]);
    expect(reset.highlights).toEqual([]);
    // Untouched fields:
    expect(reset.isEnabled).toBe(true);
    expect(reset.startDate).toBe("2026-12-27");
    expect(reset.endDate).toBe("2027-01-02");
    expect(reset.redirectUrl).toBe("https://youtube.com/custom");
  });
});
