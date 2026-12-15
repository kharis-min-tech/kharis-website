import { beforeEach, describe, expect, it, vi } from "vitest";
import { sectionDefaults } from "../../content/lib/site-contents-defaults";
import { parseSiteContents } from "./site-contents";

const state = vi.hoisted(() => ({ contents: {} as unknown }));
vi.mock("@/lib/site-contents", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./site-contents")>()),
  fetchSiteContents: async () => state.contents,
}));
vi.mock("@/lib/branches", () => ({ listBranches: async () => [] }));
vi.mock("@/lib/testimonies", () => ({ getHomeTestimonials: async () => [] }));

const [
  { default: Home },
  { default: About },
  { default: Giving },
  { default: Contact },
  { default: Media },
  { default: Quiz },
] = await Promise.all([
  import("../app/page"),
  import("../app/about/page"),
  import("../app/giving/page"),
  import("../app/contact/page"),
  import("../app/media/page"),
  import("../app/quiz/page"),
]);

const urls = (page: string, section: string) =>
  sectionDefaults("kp2", page, section).map((item) => item.url);
const item = (url: string, kind: "image" | "video" = "image") => ({
  kind,
  url,
  posterUrl: kind === "video" ? `${url}.jpg` : "",
  alt: "Test replacement",
});

beforeEach(() => {
  state.contents = parseSiteContents({});
});

describe("KP2 website and Studio media mapping", () => {
  it("uses the same built-in home media that Studio previews", async () => {
    const { media } = (await Home()).props;
    expect(media.mosaic.map((panel: { src: string }) => panel.src)).toEqual(
      urls("home", "heroMosaic"),
    );
    expect(media.mosaic.map((panel: { poster: string }) => panel.poster)).toEqual(
      sectionDefaults("kp2", "home", "heroMosaic").map((panel) => panel.posterUrl),
    );
    expect(media.introPhoto).toBe(urls("home", "introPhoto")[0]);
    expect(media.pastorPhoto).toBe(urls("home", "pastorPhoto")[0]);
    expect(media.knowKharis).toEqual(urls("home", "knowKharis"));
    expect(media.testimonyPhotos.map((photo: { src: string }) => photo.src)).toEqual(
      urls("home", "testimonyPhotos"),
    );
    expect(media.appScreens).toEqual(urls("home", "appScreens"));
  });

  it("sends home replacements to the correct panels", async () => {
    state.contents = parseSiteContents({
      pages: {
        home: {
          heroMosaic: {
            items: [
              item("https://example.org/first.mp4", "video"),
              item("https://example.org/second.jpg"),
              item("https://example.org/third.mp4", "video"),
              item("https://example.org/fourth.jpg"),
            ],
          },
          introPhoto: { url: "https://example.org/intro.jpg" },
          pastorPhoto: { url: "https://example.org/pastor.jpg" },
          testimonyPhotos: {
            items: [
              item("https://example.org/testimony1.jpg"),
              item("https://example.org/testimony2.jpg"),
              item("https://example.org/testimony3.jpg"),
            ],
          },
          appScreens: {
            items: [
              item("https://example.org/app1.jpg"),
              item("https://example.org/app2.jpg"),
              item("https://example.org/app3.jpg"),
            ],
          },
          knowKharis: {
            items: [
              item("https://example.org/about.jpg"),
              item("https://example.org/life.jpg"),
              item("https://example.org/service.jpg"),
            ],
          },
        },
      },
    });
    const { media } = (await Home()).props;
    expect(media.mosaic[0]).toEqual({
      kind: "video",
      src: "https://example.org/first.mp4",
      poster: "https://example.org/first.mp4.jpg",
    });
    expect(media.mosaic[1].src).toBe("https://example.org/second.jpg");
    expect(media.mosaic[2].src).toBe("https://example.org/third.mp4");
    expect(media.mosaic[3].src).toBe("https://example.org/fourth.jpg");
    expect(media.introPhoto).toBe("https://example.org/intro.jpg");
    expect(media.pastorPhoto).toBe("https://example.org/pastor.jpg");
    expect(media.testimonyPhotos.map((photo: { src: string }) => photo.src)).toEqual([
      "https://example.org/testimony1.jpg",
      "https://example.org/testimony2.jpg",
      "https://example.org/testimony3.jpg",
    ]);
    expect(media.appScreens).toEqual([
      "https://example.org/app1.jpg",
      "https://example.org/app2.jpg",
      "https://example.org/app3.jpg",
    ]);
    expect(media.knowKharis).toEqual([
      "https://example.org/about.jpg",
      "https://example.org/life.jpg",
      "https://example.org/service.jpg",
    ]);
  });

  it("matches built-in About, Giving, Contact, Media and Quiz photos", async () => {
    const about = (await About()).props.media;
    expect(about.aboutHero).toBe(urls("about", "aboutHero")[0]);
    expect(about.visionHero).toBe(urls("about", "visionHero")[0]);
    expect(about.foundersBanner).toBe(urls("about", "foundersBanner")[0]);
    const giving = (await Giving()).props;
    expect(giving.heroStack.map((photo: { src: string }) => photo.src)).toEqual(
      urls("giving", "heroStack"),
    );
    expect(giving.buildingPhoto).toBe(urls("giving", "building")[0]);
    expect((await Contact()).props.letterPhoto.src).toBe(urls("contact", "letterPhoto")[0]);
    expect((await Media()).props.hero).toBe(urls("media", "hero")[0]);
    const quiz = (await Quiz()).props;
    expect(quiz.heroImages.map((photo: { src: string }) => photo.src)).toEqual(
      urls("quiz", "heroPhotos"),
    );
    expect(quiz.childrensIllustration).toBe(urls("quiz", "childrensIllustration")[0]);
  });

  it("routes replacements to the matching page and section", async () => {
    state.contents = parseSiteContents({
      pages: {
        about: {
          aboutHero: { url: "https://example.org/about-hero.jpg" },
          visionHero: { url: "https://example.org/vision.jpg" },
          foundersBanner: { url: "https://example.org/founders.jpg" },
          leadershipPortraits: {
            items: [item("https://example.org/david.jpg"), item("https://example.org/awo.jpg")],
          },
        },
        giving: {
          building: { url: "https://example.org/building.jpg" },
          heroStack: {
            items: [
              item("https://example.org/give1.jpg"),
              item("https://example.org/give2.jpg"),
              item("https://example.org/give3.jpg"),
            ],
          },
        },
        contact: { letterPhoto: { url: "https://example.org/contact.jpg" } },
        media: { hero: { url: "https://example.org/media.jpg" } },
        quiz: {
          childrensIllustration: { url: "https://example.org/children.jpg" },
          heroPhotos: {
            items: Array.from({ length: 7 }, (_, i) => item(`https://example.org/quiz${i}.jpg`)),
          },
        },
      },
    });
    const about = (await About()).props.media;
    expect([
      about.aboutHero,
      about.visionHero,
      about.foundersBanner,
      ...about.leadershipPortraits,
    ]).toEqual([
      "https://example.org/about-hero.jpg",
      "https://example.org/vision.jpg",
      "https://example.org/founders.jpg",
      "https://example.org/david.jpg",
      "https://example.org/awo.jpg",
    ]);
    const giving = (await Giving()).props;
    expect(giving.buildingPhoto).toBe("https://example.org/building.jpg");
    expect(giving.heroStack.map((photo: { src: string }) => photo.src)).toEqual([
      "https://example.org/give1.jpg",
      "https://example.org/give2.jpg",
      "https://example.org/give3.jpg",
    ]);
    expect((await Contact()).props.letterPhoto.src).toBe("https://example.org/contact.jpg");
    expect((await Media()).props.hero).toBe("https://example.org/media.jpg");
    const quiz = (await Quiz()).props;
    expect(quiz.childrensIllustration).toBe("https://example.org/children.jpg");
    expect(quiz.heroImages.map((photo: { src: string }) => photo.src)).toEqual(
      Array.from({ length: 7 }, (_, i) => `https://example.org/quiz${i}.jpg`),
    );
  });
});
