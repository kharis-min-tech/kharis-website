import { describe, expect, it } from "vitest";
import { parseSiteContents } from "../../lib/site-contents";
import { EVENT_CHAPTERS, EXTRA_ISSUES } from "./data";
import { lifeBookMedia } from "./studio-media";

describe("Life book Studio media", () => {
  it("keeps the existing book when Studio has no replacements", () => {
    const result = lifeBookMedia(parseSiteContents({}));
    expect(result.chapters).toEqual(EVENT_CHAPTERS);
    expect(result.issues).toEqual(EXTRA_ISSUES);
  });

  it("uses the events book background selected in Studio", () => {
    const result = lifeBookMedia(
      parseSiteContents({
        pages: {
          life: {
            eventsBackdrop: { url: "https://images.kharis.org/backdrop.jpg", alt: "Backdrop" },
          },
        },
      }),
    );
    expect(result.eventsBackdrop).toBe("https://images.kharis.org/backdrop.jpg");
  });

  it("uses replacements for the correct chapter without changing other chapters", () => {
    const chapter = EVENT_CHAPTERS[0]!;
    const image = {
      kind: "image",
      url: "https://images.kharis.org/new.jpg",
      posterUrl: "",
      alt: "New photo",
    };
    const video = {
      kind: "video",
      url: "https://images.kharis.org/new.mp4",
      posterUrl: "https://images.kharis.org/poster.jpg",
      alt: "",
    };
    const result = lifeBookMedia(
      parseSiteContents({
        pages: {
          life: {
            [`event-${chapter.id}-splash`]: { url: image.url, alt: image.alt },
            [`event-${chapter.id}-gallery`]: { items: [image] },
            [`event-${chapter.id}-video`]: { items: [video] },
          },
        },
      }),
    );
    expect(result.chapters[0]?.splash.src).toBe(image.url);
    expect(result.chapters[0]?.gallery).toEqual([{ src: image.url, alt: image.alt }]);
    expect(result.chapters[0]?.video).toEqual({ src: video.url, poster: video.posterUrl });
    expect(result.chapters[1]).toEqual(EVENT_CHAPTERS[1]);
  });

  it("respects a deliberately emptied gallery", () => {
    const chapter = EVENT_CHAPTERS[0]!;
    const result = lifeBookMedia(
      parseSiteContents({
        pages: {
          life: {
            [`event-${chapter.id}-gallery`]: { items: [], customized: true },
          },
        },
      }),
    );
    expect(result.chapters[0]?.gallery).toEqual([]);
  });

  it("does not let an image in the video slot replace the main photo", () => {
    const event = EVENT_CHAPTERS[0]!;
    const result = lifeBookMedia(
      parseSiteContents({
        pages: {
          life: {
            [`event-${event.id}-splash`]: {
              url: "https://images.kharis.org/main.jpg",
              alt: "Main",
            },
            [`event-${event.id}-video`]: {
              items: [{ kind: "image", url: "https://images.kharis.org/other.jpg", alt: "Other" }],
            },
          },
        },
      }),
    );
    expect(result.chapters[0]?.splash.src).toBe("https://images.kharis.org/main.jpg");
    expect(result.chapters[0]?.video).toEqual(event.video);
  });

  it("uses the current chapter photo when a new video has no poster", () => {
    const event = EVENT_CHAPTERS[0]!;
    const result = lifeBookMedia(
      parseSiteContents({
        pages: {
          life: {
            [`event-${event.id}-splash`]: {
              url: "https://images.kharis.org/main.jpg",
              alt: "Main",
            },
            [`event-${event.id}-video`]: {
              items: [{ kind: "video", url: "https://images.kharis.org/new.mp4", posterUrl: "" }],
            },
          },
        },
      }),
    );
    expect(result.chapters[0]?.video?.poster).toBe("https://images.kharis.org/main.jpg");
  });
});
