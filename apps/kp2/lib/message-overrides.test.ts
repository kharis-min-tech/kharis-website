import { describe, expect, it } from "vitest";
import { applyMessageOverrides } from "./message-overrides";
import { parseSiteContents, listSlot } from "./site-contents";

const feed = [
  {
    id: "NOiT8EPTMrg",
    title: "First message",
    thumbnail: "old.jpg",
    publishedAt: "2021-01-01T00:00:00Z",
  },
  { id: "9uYPZYrTHIA", title: "Second message", thumbnail: "second.jpg" },
];

describe("message replacements", () => {
  it("replaces only the selected video and leaves the live feed intact", () => {
    const contents = parseSiteContents({
      pages: {
        messages: {
          youtubeOverrides: {
            items: [
              {
                kind: "video",
                key: "https://youtu.be/NOiT8EPTMrg",
                url: "https://youtu.be/KBFfpU0mX2U",
                alt: "New message",
                posterUrl: "https://images.kharis.org/new.jpg",
              },
            ],
          },
        },
      },
    });
    const result = applyMessageOverrides(feed, listSlot(contents, "messages", "youtubeOverrides"));
    expect(result[0]).toMatchObject({
      id: "KBFfpU0mX2U",
      title: "New message",
      thumbnail: "https://images.kharis.org/new.jpg",
    });
    expect(result[1]).toEqual(feed[1]);
    expect(result[0]?.publishedAt).toBeUndefined();
  });

  it("allows a thumbnail change without replacing the video", () => {
    const result = applyMessageOverrides(feed, [
      { kind: "video", key: feed[0]!.id, url: feed[0]!.id, alt: "", posterUrl: "new.jpg" },
    ]);
    expect(result[0]).toMatchObject({
      id: feed[0]!.id,
      title: feed[0]!.title,
      thumbnail: "new.jpg",
      publishedAt: feed[0]!.publishedAt,
    });
  });

  it("adds a selected message without hiding new automatic messages", () => {
    const result = applyMessageOverrides(feed, [
      { kind: "video", url: "https://youtu.be/KBFfpU0mX2U", alt: "Added", posterUrl: "" },
    ]);
    expect(result.map((item) => item.id)).toEqual(["KBFfpU0mX2U", ...feed.map((item) => item.id)]);
  });
});
