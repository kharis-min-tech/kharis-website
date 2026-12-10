import { beforeEach, describe, expect, it, vi } from "vitest";

const { list, upsert, updateWhere } = vi.hoisted(() => ({
  list: vi.fn(),
  upsert: vi.fn(),
  updateWhere: vi.fn(),
}));

vi.mock("./studio-data", () => ({
  studioData: { list, upsert, updateWhere },
}));

const { saveSitePage, parseSiteContents } = await import("./site-contents");

type Stored = {
  pages: Record<string, Record<string, unknown>>;
  updatedAt: string;
};

/** The one app_config row, with a page per website section we care about. */
function row(updatedAt: string, pages: Record<string, Record<string, unknown>>) {
  return [{ value: { pages, updatedAt } satisfies Stored }];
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

describe("saveSitePage", () => {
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
});
