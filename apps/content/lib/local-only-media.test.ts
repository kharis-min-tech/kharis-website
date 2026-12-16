import { describe, expect, it } from "vitest";
import {
  assertNoLocalOnlyAddresses,
  localOnlyAddresses,
  localOnlyReason,
} from "./local-only-media";

describe("localOnlyReason", () => {
  it("accepts what a visitor can load", () => {
    for (const url of [
      "https://images.kharis.org/site-media/spotlight/kharis/a.jpg",
      "http://images.kharis.org/site-media/a.jpg",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "/kp2/assets/life/bass/13-601A0510.jpg",
      "/images/testimony-1.jpg",
      "",
      "   ",
    ]) {
      expect({ url, reason: localOnlyReason(url) }).toEqual({ url, reason: null });
    }
  });

  /* The address that actually reached site_contents_*, from a Studio run with
     `npm run dev` and no R2 credentials. */
  it("rejects Studio's own development proxy", () => {
    expect(
      localOnlyReason(
        "http://localhost:3002/api/media/site-media/spotlight/shared/nye-crossover-night-2026/50aab275.jpg",
      ),
    ).toBe("it points at localhost");
  });

  it("rejects the other addresses that only resolve where they were saved", () => {
    const cases: Array<[string, string]> = [
      ["http://127.0.0.1:3002/api/media/a.jpg", "it points at a private network address"],
      ["http://[::1]:3002/a.jpg", "it points at localhost"],
      ["http://studio.localhost/a.jpg", "it points at localhost"],
      ["http://macbook-pro.local:3002/a.jpg", "it points at a name only this network resolves"],
      ["http://192.168.0.57:3000/kp2/assets/a.jpg", "it points at a private network address"],
      ["http://10.0.0.4/a.jpg", "it points at a private network address"],
      ["http://172.20.1.9/a.jpg", "it points at a private network address"],
      [
        "blob:http://localhost:3002/8f1c-4a",
        "it is a browser or filesystem address, not an uploaded file",
      ],
      [
        "file:///Users/someone/Pictures/a.jpg",
        "it is a browser or filesystem address, not an uploaded file",
      ],
    ];
    for (const [url, reason] of cases) {
      expect({ url, reason: localOnlyReason(url) }).toEqual({ url, reason });
    }
  });

  /* 172.15 and 172.32 sit outside the private block, and a hostname that
     merely starts with a private-looking label is a public name. */
  it("does not over-reach", () => {
    for (const url of [
      "http://172.15.0.1/a.jpg",
      "http://172.32.0.1/a.jpg",
      "http://127.example.org/a.jpg",
      "https://localhost.kharis.org/a.jpg",
    ]) {
      expect({ url, reason: localOnlyReason(url) }).toEqual({ url, reason: null });
    }
  });

  /* Prose shares a page with addresses. A colon in a sentence is not a URL. */
  it("ignores text that is not an address", () => {
    for (const text of [
      "Note: doors open at 6pm",
      "Christmas Carol Service 2026",
      "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      "mailto:hello@example.org",
    ]) {
      expect({ text, reason: localOnlyReason(text) }).toEqual({ text, reason: null });
    }
  });
});

describe("localOnlyAddresses", () => {
  it("names the field it found, through arrays and nesting", () => {
    const payload = {
      items: [
        { url: "https://images.kharis.org/a.jpg", posterUrl: "" },
        { url: "http://localhost:3002/api/media/b.jpg", posterUrl: "" },
      ],
    };
    expect(localOnlyAddresses(payload, "life")).toEqual([
      {
        path: "life.items[1].url",
        url: "http://localhost:3002/api/media/b.jpg",
        reason: "it points at localhost",
      },
    ]);
  });

  it("finds nothing in a payload that is entirely public", () => {
    expect(
      localOnlyAddresses({ items: [{ url: "https://images.kharis.org/a.jpg" }] }, "life"),
    ).toEqual([]);
  });
});

describe("assertNoLocalOnlyAddresses", () => {
  it("passes a clean payload through", () => {
    expect(() =>
      assertNoLocalOnlyAddresses({ url: "https://images.kharis.org/a.jpg" }, "about"),
    ).not.toThrow();
  });

  it("tells the editor which field and what to do", () => {
    expect(() =>
      assertNoLocalOnlyAddresses(
        { mediaUrl: "http://localhost:3002/api/media/a.jpg" },
        "spotlight",
      ),
    ).toThrow(/Upload this from the deployed Studio.*spotlight\.mediaUrl.*it points at localhost/s);
  });

  it("counts the rest rather than listing them all", () => {
    expect(() =>
      assertNoLocalOnlyAddresses(
        {
          items: [
            { url: "http://localhost:3002/a.jpg" },
            { url: "http://localhost:3002/b.jpg" },
            { url: "http://localhost:3002/c.jpg" },
          ],
        },
        "life",
      ),
    ).toThrow(/and 2 more/);
  });
});
