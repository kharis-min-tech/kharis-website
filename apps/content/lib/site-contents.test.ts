import { beforeEach, describe, expect, it, vi } from "vitest";
import { pagesForWorkspace, sectionSlotCount } from "./site-contents-schema";

const { list, upsert, updateWhere } = vi.hoisted(() => ({
  list: vi.fn(),
  upsert: vi.fn(),
  updateWhere: vi.fn(),
}));

vi.mock("./studio-data", () => ({
  studioData: { list, upsert, updateWhere },
}));

const {
  parseSiteContents,
  saveFastingSettings,
  saveSeasonalFeatures,
  saveSitePage,
  saveSpotlightAndSeasonal,
  saveSpotlightCampaign,
  syncFastingToWebsites,
  syncSpotlightToWebsites,
} = await import("./site-contents");

type Stored = {
  pages: Record<string, Record<string, unknown>>;
  updatedAt: string;
  spotlight?: Record<string, unknown>;
};

/** The one app_config row, with a page per website section we care about. */
function row(
  updatedAt: string,
  pages: Record<string, Record<string, unknown>>,
  spotlight?: Record<string, unknown>,
) {
  return [{ value: { pages, updatedAt, ...(spotlight ? { spotlight } : {}) } satisfies Stored }];
}

/** The `about` page's single `cover` slot, carrying `text` as its alt. */
function about(text: string) {
  return { cover: { url: "", alt: text } };
}

/** The `give` page's single `buildingPhoto` slot. Each page has its own ids. */
function give(text: string) {
  return { buildingPhoto: { url: "", alt: text } };
}

function contentsWith(pageId: string, page: Record<string, unknown>) {
  return { pages: { [pageId]: page }, updatedAt: "" } as never;
}

beforeEach(() => {
  list.mockReset();
  upsert.mockReset();
  updateWhere.mockReset();
});

describe("refusing a local-only media address", () => {
  /* A local Studio writes `http://localhost:3002/api/media/<key>` by design,
     and reads the same Supabase project as the deployed one, so without this
     a dev save persists an address that resolves on one computer and names a
     file that was never uploaded anywhere else. One reached site_contents_*
     that way. The check runs on the payload, before any read, so nothing is
     written and the retry loop is never entered. */
  const localUrl = "http://localhost:3002/api/media/site-media/spotlight/shared/nye/50aab275.jpg";

  it("rejects a page slot, without touching the row", async () => {
    await expect(
      saveSitePage("kharis", "about", contentsWith("about", { cover: { url: localUrl, alt: "" } })),
    ).rejects.toThrow(/Upload this from the deployed Studio/);
    expect(list).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
    expect(updateWhere).not.toHaveBeenCalled();
  });

  it("rejects a spotlight campaign", async () => {
    await expect(
      saveSpotlightCampaign("kharis", {
        id: "nye-crossover-night-2026",
        isEnabled: true,
        theme: "announcement",
        mediaType: "poster",
        mediaUrl: localUrl,
        pillLabel: "",
        dateBadge: "",
        title: "NYE Crossover Night",
        subtitle: "",
        ctaText: "",
        redirectUrl: "",
        startDate: "2026-12-31",
        endDate: "2027-01-01",
      }),
    ).rejects.toThrow(/spotlight\.mediaUrl/);
    expect(upsert).not.toHaveBeenCalled();
  });

  /* The check runs on the payload, not on the state a save carries forward,
     so one bad address already in the row cannot wedge every later save of an
     unrelated page. Guarding `next` instead would do exactly that. */
  it("does not block an unrelated page when the row already holds one", async () => {
    list.mockResolvedValue(
      row("2026-12-16T00:00:00.000Z", { give: { buildingPhoto: { url: localUrl, alt: "" } } }),
    );
    updateWhere.mockResolvedValue(1);
    const saved = await saveSitePage("kharis", "about", contentsWith("about", about("new")));
    expect(saved.contents.pages.about?.cover).toEqual({ url: "", alt: "new" });
    expect(updateWhere).toHaveBeenCalledTimes(1);
  });

  it("still saves the same slot with a CDN address", async () => {
    list.mockResolvedValue([]);
    upsert.mockResolvedValue(undefined);
    const saved = await saveSitePage(
      "kharis",
      "about",
      contentsWith("about", {
        cover: { url: "https://images.kharis.org/site-media/about/a.jpg", alt: "A" },
      }),
    );
    expect(saved.contents.pages.about?.cover).toEqual({
      url: "https://images.kharis.org/site-media/about/a.jpg",
      alt: "A",
    });
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});

describe("saveSitePage", () => {
  it("preserves a distinct media replacement in every KP2 Studio slot", async () => {
    for (const page of pagesForWorkspace("kp2")) {
      const sections: Record<string, unknown> = {};
      for (const section of page.sections) {
        if (section.kind === "deferred") continue;
        const url = `https://example.org/${page.id}/${section.id}`;
        if (section.kind === "single") sections[section.id] = { url, alt: section.label };
        else {
          const count = section.kind === "fixedList" ? sectionSlotCount(section) : 1;
          sections[section.id] = {
            items: Array.from({ length: count }, (_, index) => ({
              kind: section.allowVideo ? "video" : "image",
              url: `${url}/${index}`,
              posterUrl: section.allowVideo ? `${url}/${index}.jpg` : "",
              alt: section.label,
            })),
          };
        }
      }
      list.mockResolvedValue([]);
      await saveSitePage("kp2", page.id, contentsWith(page.id, sections));
      const stored = (upsert.mock.calls.at(-1)?.[1] as { value: Stored }).value;
      const saved = parseSiteContents("kp2", stored).pages[page.id];
      for (const section of page.sections) {
        if (section.kind === "deferred") continue;
        const slot = saved?.[section.id];
        if (section.kind === "single") {
          expect(slot).toMatchObject({ url: `https://example.org/${page.id}/${section.id}` });
        } else {
          const count = section.kind === "fixedList" ? sectionSlotCount(section) : 1;
          expect(slot && "items" in slot ? slot.items.map((item) => item.url) : []).toEqual(
            Array.from(
              { length: count },
              (_, index) => `https://example.org/${page.id}/${section.id}/${index}`,
            ),
          );
        }
      }
    }
  });

  it("preserves a message's original YouTube link when saving a replacement", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", {}));
    updateWhere.mockResolvedValue(1);
    await saveSitePage(
      "kp2",
      "messages",
      contentsWith("messages", {
        youtubeOverrides: {
          items: [
            {
              kind: "video",
              key: "https://youtu.be/NOiT8EPTMrg",
              url: "https://youtu.be/KBFfpU0mX2U",
              posterUrl: "",
              alt: "New message",
            },
          ],
        },
      }),
    );
    const [, , patch] = updateWhere.mock.calls[0];
    const stored = (patch as { value: Stored }).value;
    expect(parseSiteContents("kp2", stored).pages.messages?.youtubeOverrides).toMatchObject({
      items: [{ key: "https://youtu.be/NOiT8EPTMrg", url: "https://youtu.be/KBFfpU0mX2U" }],
    });
  });
  it("preserves an intentionally empty KP2 Life gallery when publishing", async () => {
    const section = "event-bass-gallery";
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", {}));
    updateWhere.mockResolvedValue(1);
    await saveSitePage(
      "kp2",
      "life",
      contentsWith("life", {
        [section]: { items: [], customized: true },
      }),
    );
    const [, , patch] = updateWhere.mock.calls[0];
    const stored = (patch as { value: Stored }).value;
    expect(parseSiteContents("kp2", stored).pages.life?.[section]).toEqual({
      items: [],
      customized: true,
    });
  });
  it("keeps the pages it is not editing", async () => {
    list.mockResolvedValue(
      row("2026-12-01T10:00:00.000Z", {
        about: about("old about"),
        give: give("a give page saved by someone else"),
      }),
    );
    updateWhere.mockResolvedValue(1);

    const saved = await saveSitePage("kharis", "about", contentsWith("about", about("new about")));

    const [, , patch] = updateWhere.mock.calls[0];
    const written = (patch as { value: Stored }).value;
    expect(written.pages.about.cover).toMatchObject({ alt: "new about" });
    expect(written.pages.give.buildingPhoto).toMatchObject({
      alt: "a give page saved by someone else",
    });
    expect(saved.contents.pages.give.buildingPhoto).toMatchObject({
      alt: "a give page saved by someone else",
    });
  });

  it("writes conditionally on the timestamp it read", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("old") }));
    updateWhere.mockResolvedValue(1);

    await saveSitePage("kharis", "about", contentsWith("about", about("new")));

    const [resource, where] = updateWhere.mock.calls[0];
    expect(resource).toBe("app_config");
    expect(where).toEqual({ key: "site_contents_kharis", updatedAt: "2026-12-01T10:00:00.000Z" });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("re-reads and re-applies when another save lands first", async () => {
    list
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", { about: about("old") }))
      .mockResolvedValueOnce(
        row("2026-12-01T10:00:05.000Z", { about: about("old"), give: give("landed meanwhile") }),
      );
    updateWhere.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

    const saved = await saveSitePage("kharis", "about", contentsWith("about", about("new")));

    expect(updateWhere).toHaveBeenCalledTimes(2);
    const [, secondWhere, secondPatch] = updateWhere.mock.calls[1];
    expect(secondWhere).toMatchObject({ updatedAt: "2026-12-01T10:00:05.000Z" });
    const written = (secondPatch as { value: Stored }).value;
    expect(written.pages.about.cover).toMatchObject({ alt: "new" });
    expect(written.pages.give.buildingPhoto).toMatchObject({ alt: "landed meanwhile" });
    expect(saved.overwrote).toBe(false);
  });

  it("gives up rather than looping forever", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("old") }));
    updateWhere.mockResolvedValue(0);

    await expect(
      saveSitePage("kharis", "about", contentsWith("about", about("new"))),
    ).rejects.toThrow(/someone else/i);
  });

  it("creates the row plainly when there is none to compare against", async () => {
    list.mockResolvedValue([]);
    upsert.mockResolvedValue(null);

    await saveSitePage("kharis", "about", contentsWith("about", about("first ever")));

    expect(updateWhere).not.toHaveBeenCalled();
    const [resource, written] = upsert.mock.calls[0];
    expect(resource).toBe("app_config");
    expect((written as { key: string }).key).toBe("site_contents_kharis");
  });

  it("writes a legacy row with no timestamp plainly, stamping one for next time", async () => {
    list.mockResolvedValue(row("", { about: about("old") }));
    upsert.mockResolvedValue(null);

    const saved = await saveSitePage("kharis", "about", contentsWith("about", about("new")));

    expect(updateWhere).not.toHaveBeenCalled();
    expect(saved.contents.updatedAt).not.toBe("");
  });

  it("reports an overwrite only when this same page changed underneath", async () => {
    list.mockResolvedValue(
      row("2026-12-01T10:00:00.000Z", { about: about("someone else's words") }),
    );
    updateWhere.mockResolvedValue(1);

    const merged = await saveSitePage(
      "kharis",
      "about",
      contentsWith("about", about("mine")),
      about("someone else's words") as never,
    );
    expect(merged.overwrote).toBe(false);

    const clobbered = await saveSitePage(
      "kharis",
      "about",
      contentsWith("about", about("mine")),
      about("what I loaded") as never,
    );
    expect(clobbered.overwrote).toBe(true);
  });

  it("refuses a page the schema does not declare", async () => {
    await expect(
      saveSitePage("kharis", "not-a-page", contentsWith("not-a-page", {})),
    ).rejects.toThrow(/not in the site contents map/i);
    expect(list).not.toHaveBeenCalled();
  });

  it("preserves an existing spotlight campaign when saving a page", async () => {
    const spotlight = {
      id: "carol-2026",
      isEnabled: true,
      theme: "christmas",
      mediaType: "poster",
      mediaUrl: "",
      pillLabel: "Carol Service",
      dateBadge: "20 Dec",
      title: "Christmas Carol Service",
      subtitle: "Join us",
      ctaText: "Visit",
      redirectUrl: "/locations",
      startDate: "2026-12-01",
      endDate: "2026-12-26",
    };
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("old") }, spotlight));
    updateWhere.mockResolvedValue(1);

    const saved = await saveSitePage("kharis", "about", contentsWith("about", about("new")));

    const [, , patch] = updateWhere.mock.calls[0];
    const written = (patch as { value: Stored }).value;
    expect(written.spotlight?.id).toBe("carol-2026");
    expect(saved.contents.spotlight?.id).toBe("carol-2026");
  });
});

describe("saveSpotlightCampaign", () => {
  it("preserves existing pages and writes conditionally on updatedAt", async () => {
    list.mockResolvedValue(
      row("2026-12-01T10:00:00.000Z", {
        about: about("existing about"),
      }),
    );
    updateWhere.mockResolvedValue(1);

    const saved = await saveSpotlightCampaign("kharis", {
      id: "nye-2026",
      isEnabled: true,
      theme: "nye",
      mediaType: "video",
      mediaUrl: "https://images.kharis.org/crossover.mp4",
      pillLabel: "Crossover Night",
      dateBadge: "31 Dec",
      title: "NYE Crossover Night",
      subtitle: "Step into 2027",
      ctaText: "Find Your Branch",
      redirectUrl: "/locations",
      startDate: "2026-12-27",
      endDate: "2027-01-02",
    });

    expect(saved.id).toBe("nye-2026");
    const [, where, patch] = updateWhere.mock.calls[0];
    expect(where).toEqual({ key: "site_contents_kharis", updatedAt: "2026-12-01T10:00:00.000Z" });
    const written = (patch as { value: Stored }).value;
    expect(written.pages.about.cover).toMatchObject({ alt: "existing about" });
    expect(written.spotlight).toMatchObject({ id: "nye-2026", isEnabled: true });
  });

  it("rejects inverted start and end dates before hitting storage", async () => {
    await expect(
      saveSpotlightCampaign("kharis", {
        id: "bad-dates",
        isEnabled: true,
        theme: "announcement",
        mediaType: "poster",
        mediaUrl: "",
        pillLabel: "Event",
        dateBadge: "Soon",
        title: "Event",
        subtitle: "",
        ctaText: "View",
        redirectUrl: "/life",
        startDate: "2026-12-30",
        endDate: "2026-12-01",
      }),
    ).rejects.toThrow(/end date/i);
    expect(list).not.toHaveBeenCalled();
  });
});

describe("saveFastingSettings and saveSeasonalFeatures", () => {
  it("saves fasting settings while preserving pages and spotlight", async () => {
    const spotlight = {
      id: "carol-2026",
      isEnabled: true,
      theme: "christmas",
      mediaType: "poster",
      mediaUrl: "",
      pillLabel: "Carol Service",
      dateBadge: "20 Dec",
      title: "Christmas Carol Service",
      subtitle: "Join us",
      ctaText: "Visit",
      redirectUrl: "/locations",
      startDate: "2026-12-01",
      endDate: "2026-12-26",
    };
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("kept") }, spotlight));
    updateWhere.mockResolvedValue(1);

    const saved = await saveFastingSettings("kharis", {
      isEnabled: false,
      dateBadge: "1st - 21st June 2026",
      title: "Fasting Schedule",
      coverImageUrl: "https://images.kharis.org/site-media/fasting/cover.jpg",
      coverImageAlt: "Fasting Schedule poster",
      pdfUrl: "https://images.kharis.org/site-media/fasting/booklet.pdf",
      downloadLabel: "Download Booklet (PDF)",
    });

    expect(saved.isEnabled).toBe(false);
    expect(saved.coverImageUrl).toBe("https://images.kharis.org/site-media/fasting/cover.jpg");
    const [, , patch] = updateWhere.mock.calls[0];
    const written = (patch as { value: Stored & { fasting?: unknown } }).value;
    expect(written.pages.about.cover).toMatchObject({ alt: "kept" });
    expect(written.spotlight?.id).toBe("carol-2026");
    expect(written.fasting).toMatchObject({
      isEnabled: false,
      pdfUrl: "https://images.kharis.org/site-media/fasting/booklet.pdf",
    });
  });

  it("saves seasonal mascot hat toggle without overwriting existing pages", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("kept") }));
    updateWhere.mockResolvedValue(1);

    const saved = await saveSeasonalFeatures("kharis", { mascotChristmasHat: false });

    expect(saved.mascotChristmasHat).toBe(false);
    const [, where, patch] = updateWhere.mock.calls[0];
    expect(where).toEqual({ key: "site_contents_kharis", updatedAt: "2026-12-01T10:00:00.000Z" });
    const written = (patch as { value: Stored & { seasonal?: unknown } }).value;
    expect(written.pages.about.cover).toMatchObject({ alt: "kept" });
    expect(written.seasonal).toEqual({ mascotChristmasHat: false });
  });

  it("falls back to upsert when the deployed API rejects PATCH on app_config", async () => {
    list.mockResolvedValue(row("2026-12-01T10:00:00.000Z", { about: about("kept") }));
    updateWhere.mockRejectedValue(new Error("Studio can't update app_config"));
    upsert.mockResolvedValue(undefined);

    const saved = await saveFastingSettings("kharis", {
      isEnabled: true,
      dateBadge: "1st - 21st June 2026",
      title: "Fasting Schedule",
      coverImageUrl: "",
      coverImageAlt: "Fasting Schedule",
      pdfUrl: "https://images.kharis.org/site-media/fasting/booklet.pdf",
      downloadLabel: "Download Booklet (PDF)",
    });

    expect(saved.pdfUrl).toBe("https://images.kharis.org/site-media/fasting/booklet.pdf");
    expect(upsert).toHaveBeenCalledTimes(1);
    const [resource, writtenRow] = upsert.mock.calls[0];
    expect(resource).toBe("app_config");
    expect((writtenRow as { key: string }).key).toBe("site_contents_kharis");
  });

  it("atomically saves spotlight (including cleared empty fields) and seasonal toggles in one write", async () => {
    list.mockResolvedValue(
      row(
        "2026-12-01T10:00:00.000Z",
        { about: about("kept") },
        {
          id: "old",
          title: "Old",
          details: [{ label: "Date", value: "20 Dec" }],
          highlights: [{ time: "6 PM", title: "Carols", detail: "Choir" }],
          body: "Old message",
        },
      ),
    );
    updateWhere.mockResolvedValue(1);

    const result = await saveSpotlightAndSeasonal(
      "kharis",
      {
        id: "christmas-2026",
        isEnabled: true,
        theme: "christmas",
        mediaType: "video",
        mediaUrl: "https://images.kharis.org/video.mp4",
        pillLabel: "Christmas",
        dateBadge: "20 Dec",
        title: "Merry Christmas!",
        subtitle: "Join us",
        ctaText: "Watch a Special Christmas Service",
        redirectUrl: "https://www.youtube.com/live/71yzF9EfC3g",
        closingCtaText: "Find a Branch",
        closingRedirectUrl: "/locations",
        startDate: "2026-12-01",
        endDate: "2026-12-26",
        body: "",
        details: [],
        highlights: [],
        closingNote: "Find your nearest branch.",
      },
      { mascotChristmasHat: true },
    );

    expect(updateWhere).toHaveBeenCalledTimes(1);
    expect(result.spotlight.details).toEqual([]);
    expect(result.spotlight.highlights).toEqual([]);
    expect(result.spotlight.body).toBe("");
    expect(result.spotlight.closingCtaText).toBe("Find a Branch");
    expect(result.spotlight.closingRedirectUrl).toBe("/locations");
    expect(result.seasonal).toEqual({ mascotChristmasHat: true });
    const [, , patch] = updateWhere.mock.calls[0];
    const written = (patch as { value: Stored & { seasonal?: unknown } }).value;
    expect(written.spotlight?.details).toEqual([]);
    expect(written.spotlight?.highlights).toEqual([]);
    expect(written.spotlight?.body).toBe("");
    expect(written.seasonal).toEqual({ mascotChristmasHat: true });
  });

  it("syncSpotlightToWebsites updates media only across both sites while keeping per-site copy", async () => {
    list
      .mockResolvedValueOnce(
        row(
          "2026-12-01T10:00:00.000Z",
          { about: about("kharis") },
          {
            id: "christmas-2026",
            isEnabled: true,
            theme: "christmas",
            mediaType: "poster",
            mediaUrl: "https://images.kharis.org/old-k.jpg",
            pillLabel: "Carol Service",
            dateBadge: "20 Dec",
            title: "Kharis Christmas",
            subtitle: "Kharis copy",
            ctaText: "Watch",
            redirectUrl: "https://youtube.com/1",
            closingRedirectUrl: "/locations",
            startDate: "2026-12-01",
            endDate: "2026-12-26",
          },
        ),
      )
      .mockResolvedValueOnce(
        row(
          "2026-12-01T10:00:00.000Z",
          { about: about("kp2") },
          {
            id: "kp2-christmas-2026",
            isEnabled: true,
            theme: "christmas",
            mediaType: "poster",
            mediaUrl: "https://images.kharis.org/old-p.jpg",
            pillLabel: "KP2 Christmas",
            dateBadge: "18 Dec",
            title: "KP2 Winter Jam",
            subtitle: "KP2 copy",
            ctaText: "Watch",
            redirectUrl: "https://youtube.com/2",
            closingRedirectUrl: "/branches",
            startDate: "2026-12-01",
            endDate: "2026-12-26",
          },
        ),
      );
    updateWhere.mockResolvedValue(1);

    const synced = await syncSpotlightToWebsites(
      {
        id: "shared",
        isEnabled: true,
        theme: "nye",
        mediaType: "video",
        mediaUrl: "https://images.kharis.org/nye.mp4",
        media: [
          { kind: "video", url: "https://images.kharis.org/nye.mp4", label: "Video" },
          { kind: "poster", url: "https://images.kharis.org/year.jpg", label: "2027" },
        ],
        pillLabel: "Shared",
        dateBadge: "Shared",
        title: "Shared Title Should Not Overwrite",
        subtitle: "Shared Subtitle",
        ctaText: "CTA",
        redirectUrl: "/locations",
        startDate: "2026-12-27",
        endDate: "2027-01-02",
      },
      { mascotChristmasHat: false },
      "media",
    );

    expect(updateWhere).toHaveBeenCalledTimes(2);
    expect(synced.kharis.title).toBe("Kharis Christmas");
    expect(synced.kharis.closingRedirectUrl).toBe("/locations");
    expect(synced.kharis.media).toHaveLength(2);
    expect(synced.kharis.mediaUrl).toBe("https://images.kharis.org/nye.mp4");
    expect(synced.kp2.title).toBe("KP2 Winter Jam");
    expect(synced.kp2.closingRedirectUrl).toBe("/branches");
    expect(synced.kp2.media).toHaveLength(2);
    expect(synced.kp2.mediaType).toBe("video");
  });

  it("syncSpotlightToWebsites updates full spotlight and seasonal while mapping closing routes", async () => {
    list
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", { about: about("kharis") }))
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", { about: about("kp2") }));
    updateWhere.mockResolvedValue(1);

    const synced = await syncSpotlightToWebsites(
      {
        id: "nye-2027",
        isEnabled: true,
        theme: "nye",
        mediaType: "video",
        mediaUrl: "https://images.kharis.org/nye.mp4",
        media: [
          { kind: "video", url: "https://images.kharis.org/nye.mp4", label: "Video" },
          { kind: "poster", url: "https://images.kharis.org/jan.jpg", label: "January" },
        ],
        pillLabel: "Crossover",
        dateBadge: "31 Dec",
        title: "Crossover Night 2027",
        subtitle: "Step into 2027",
        ctaText: "Watch",
        redirectUrl: "https://youtube.com/live",
        closingCtaText: "Find a Branch",
        closingRedirectUrl: "/locations",
        startDate: "2026-12-27",
        endDate: "2027-01-02",
      },
      { mascotChristmasHat: false },
      "full",
    );

    expect(synced.kharis.title).toBe("Crossover Night 2027");
    expect(synced.kharis.closingRedirectUrl).toBe("/locations");
    expect(synced.kp2.title).toBe("Crossover Night 2027");
    expect(synced.kp2.closingRedirectUrl).toBe("/branches");
    expect(synced.kp2.media).toHaveLength(2);
  });

  it("syncFastingToWebsites updates media & PDF only while preserving per-site toggle and copy", async () => {
    list
      .mockResolvedValueOnce([
        {
          value: {
            pages: { about: about("kharis") },
            updatedAt: "2026-12-01T10:00:00.000Z",
            fasting: {
              isEnabled: true,
              dateBadge: "1st - 21st June 2026",
              title: "Kharis Fasting Schedule",
              coverImageUrl: "https://images.kharis.org/site-media/fasting/old.jpg",
              coverImageAlt: "Old poster",
              pdfUrl: "https://images.kharis.org/site-media/fasting/old.pdf",
              downloadLabel: "Download Kharis Booklet",
            },
          },
        },
      ])
      .mockResolvedValueOnce([
        {
          value: {
            pages: { about: about("kp2") },
            updatedAt: "2026-12-01T10:00:00.000Z",
            fasting: {
              isEnabled: false,
              dateBadge: "1st - 21st June 2026",
              title: "KP2 Fasting Schedule",
              coverImageUrl: "",
              coverImageAlt: "KP2 Fasting Schedule",
              pdfUrl: "",
              downloadLabel: "Download KP2 Booklet",
            },
          },
        },
      ]);
    updateWhere.mockResolvedValue(1);

    const synced = await syncFastingToWebsites(
      {
        isEnabled: true,
        dateBadge: "Shared Date Should Not Overwrite",
        title: "Shared Title Should Not Overwrite",
        coverImageUrl: "https://images.kharis.org/site-media/fasting/shared/promo.mp4",
        coverMediaType: "video",
        coverImageAlt: "Fasting promo video",
        pdfUrl: "https://images.kharis.org/site-media/fasting/shared/booklet.pdf",
        downloadLabel: "Shared Label",
      },
      "media",
    );

    expect(updateWhere).toHaveBeenCalledTimes(2);
    expect(synced.kharis.isEnabled).toBe(true);
    expect(synced.kharis.title).toBe("Kharis Fasting Schedule");
    expect(synced.kharis.coverImageUrl).toBe(
      "https://images.kharis.org/site-media/fasting/shared/promo.mp4",
    );
    expect(synced.kharis.coverMediaType).toBe("video");
    expect(synced.kharis.pdfUrl).toBe(
      "https://images.kharis.org/site-media/fasting/shared/booklet.pdf",
    );

    expect(synced.kp2.isEnabled).toBe(false);
    expect(synced.kp2.title).toBe("KP2 Fasting Schedule");
    expect(synced.kp2.downloadLabel).toBe("Download KP2 Booklet");
    expect(synced.kp2.coverImageUrl).toBe(
      "https://images.kharis.org/site-media/fasting/shared/promo.mp4",
    );
    expect(synced.kp2.coverMediaType).toBe("video");
    expect(synced.kp2.pdfUrl).toBe(
      "https://images.kharis.org/site-media/fasting/shared/booklet.pdf",
    );
  });

  it("syncFastingToWebsites updates full fasting settings across both sites", async () => {
    list
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", { about: about("kharis") }))
      .mockResolvedValueOnce(row("2026-12-01T10:00:00.000Z", { about: about("kp2") }));
    updateWhere.mockResolvedValue(1);

    const synced = await syncFastingToWebsites(
      {
        isEnabled: true,
        dateBadge: "5th - 25th Jan 2027",
        title: "21 Days of Prayer & Fasting",
        coverImageUrl: "https://images.kharis.org/site-media/fasting/shared/promo.mp4",
        coverMediaType: "video",
        coverImageAlt: "21 Days Fasting promo",
        pdfUrl: "https://images.kharis.org/site-media/fasting/shared/booklet.pdf",
        downloadLabel: "Download Booklet (PDF)",
      },
      "full",
    );

    expect(updateWhere).toHaveBeenCalledTimes(2);
    expect(synced.kharis).toEqual(synced.kp2);
    expect(synced.kharis.isEnabled).toBe(true);
    expect(synced.kharis.dateBadge).toBe("5th - 25th Jan 2027");
    expect(synced.kharis.coverMediaType).toBe("video");
  });
});
