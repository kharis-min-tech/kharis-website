import { describe, expect, it } from "vitest";
import {
  DEFAULT_FASTING_SETTINGS,
  DEFAULT_SEASONAL_FEATURES,
  cleanFastingSettings,
  fastingToolbarLabel,
  getVisibleBookletPages,
  isFastingVideoUrl,
  nextBookletPage,
  parseFastingSettings,
  parseSeasonalFeatures,
  prevBookletPage,
  resolveFastingCoverMediaType,
  resolveFastingSettings,
} from "./fasting";

describe("shared/fasting settings", () => {
  it("returns null when parsing empty or non-object fasting settings", () => {
    expect(parseFastingSettings(null)).toBeNull();
    expect(parseFastingSettings(undefined)).toBeNull();
    expect(parseFastingSettings("bad")).toBeNull();
  });

  it("parses and trims fasting settings with sensible defaults", () => {
    expect(
      parseFastingSettings({
        isEnabled: false,
        dateBadge: "  5th - 25th Jan 2027  ",
        title: "  21 Days of Prayer & Fasting  ",
        coverImageUrl: "  https://images.kharis.org/site-media/fasting/poster.jpg  ",
        coverImageAlt: "  ",
        pdfUrl: "  https://images.kharis.org/site-media/fasting/booklet.pdf  ",
        downloadLabel: "  ",
      }),
    ).toEqual({
      isEnabled: false,
      dateBadge: "5th - 25th Jan 2027",
      title: "21 Days of Prayer & Fasting",
      coverImageUrl: "https://images.kharis.org/site-media/fasting/poster.jpg",
      coverImageAlt: "21 Days of Prayer & Fasting",
      pdfUrl: "https://images.kharis.org/site-media/fasting/booklet.pdf",
      downloadLabel: DEFAULT_FASTING_SETTINGS.downloadLabel,
    });
  });

  it("fills defaults cleanly via cleanFastingSettings (off by default)", () => {
    expect(cleanFastingSettings({})).toEqual(DEFAULT_FASTING_SETTINGS);
    expect(DEFAULT_FASTING_SETTINGS.isEnabled).toBe(false);
  });

  it("resolves fasting to off when API is configured with no saved row, and on for offline dev", () => {
    expect(resolveFastingSettings(null, true).isEnabled).toBe(false);
    expect(resolveFastingSettings(null, false).isEnabled).toBe(true);
    expect(
      resolveFastingSettings({ ...DEFAULT_FASTING_SETTINGS, isEnabled: true }, true).isEnabled,
    ).toBe(true);
  });

  it("formats the toolbar label from the date badge", () => {
    expect(fastingToolbarLabel("1st - 21st June 2026")).toBe(
      "Fasting Booklet · 1st - 21st June 2026",
    );
    expect(fastingToolbarLabel("  ")).toBe("Fasting Booklet");
  });

  it("detects and preserves video cover media", () => {
    expect(isFastingVideoUrl("https://images.kharis.org/site-media/fasting/promo.mp4")).toBe(true);
    expect(isFastingVideoUrl("https://images.kharis.org/site-media/fasting/promo.MOV?v=1")).toBe(
      true,
    );
    expect(isFastingVideoUrl("https://images.kharis.org/site-media/fasting/poster.jpg")).toBe(
      false,
    );

    const autoDetected = parseFastingSettings({
      coverImageUrl: "https://images.kharis.org/site-media/fasting/promo.mp4",
    });
    expect(autoDetected?.coverMediaType).toBe("video");
    expect(resolveFastingCoverMediaType(autoDetected!)).toBe("video");

    const explicitVideo = cleanFastingSettings({
      coverImageUrl: "https://cdn.example.com/stream/fasting-promo",
      coverMediaType: "video",
    });
    expect(explicitVideo.coverMediaType).toBe("video");
    expect(resolveFastingCoverMediaType(explicitVideo)).toBe("video");

    const cleared = cleanFastingSettings({
      coverImageUrl: "",
      coverMediaType: "video",
    });
    expect(cleared.coverMediaType).toBeUndefined();
    expect(resolveFastingCoverMediaType(cleared)).toBe("image");
  });

  it("computes two-page spreads and single-page turns for the booklet viewer", () => {
    expect(getVisibleBookletPages(1, 31, true)).toEqual([1]);
    expect(getVisibleBookletPages(2, 31, true)).toEqual([2, 3]);
    expect(getVisibleBookletPages(3, 31, true)).toEqual([2, 3]);
    expect(getVisibleBookletPages(31, 31, true)).toEqual([30, 31]);
    expect(getVisibleBookletPages(4, 4, true)).toEqual([4]);
    expect(getVisibleBookletPages(3, 31, false)).toEqual([3]);

    expect(nextBookletPage(1, 31, true)).toBe(2);
    expect(nextBookletPage(2, 31, true)).toBe(4);
    expect(nextBookletPage(30, 31, true)).toBe(31);
    expect(prevBookletPage(4, 31, true)).toBe(2);
    expect(prevBookletPage(2, 31, true)).toBe(1);
    expect(prevBookletPage(1, 31, true)).toBe(1);
    expect(nextBookletPage(2, 31, false)).toBe(3);
    expect(prevBookletPage(3, 31, false)).toBe(2);
  });

  it("parses seasonal feature toggles cleanly (off by default)", () => {
    expect(DEFAULT_SEASONAL_FEATURES.mascotChristmasHat).toBe(false);
    expect(parseSeasonalFeatures(null)).toBeNull();
    expect(parseSeasonalFeatures({ mascotChristmasHat: true })).toEqual({
      mascotChristmasHat: true,
    });
    expect(parseSeasonalFeatures({ mascotChristmasHat: false })).toEqual({
      mascotChristmasHat: false,
    });
    expect(parseSeasonalFeatures({})).toEqual(DEFAULT_SEASONAL_FEATURES);
  });
});
