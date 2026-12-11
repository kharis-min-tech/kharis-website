import { describe, expect, it } from "vitest";
import {
  DEFAULT_FASTING_SETTINGS,
  DEFAULT_SEASONAL_FEATURES,
  cleanFastingSettings,
  fastingToolbarLabel,
  parseFastingSettings,
  parseSeasonalFeatures,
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
