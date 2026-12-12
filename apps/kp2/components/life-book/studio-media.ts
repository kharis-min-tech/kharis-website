import {
  listSlot,
  singleSlot,
  type MediaItem,
  type SingleSlot,
  type SiteContents,
} from "../../lib/site-contents";
import {
  COVER_ART,
  EVENT_CHAPTERS,
  EXTRA_ISSUES,
  FIRST_PAGE_ART,
  type BookPhoto,
  type EventChapter,
  type ExtraIssue,
} from "./data";
import { KP2_PHOTOS } from "../../lib/photography";

function photo(slot: SingleSlot | MediaItem | undefined | null, fallback: BookPhoto): BookPhoto {
  if (!slot?.url) return fallback;
  return { src: slot.url, alt: slot.alt || fallback.alt, position: fallback.position };
}

function gallery(items: MediaItem[], fallback: BookPhoto[], customized = false): BookPhoto[] {
  const supplied = items.filter((item) => item.url && item.kind === "image");
  return supplied.length || customized
    ? supplied.map((item) => {
        const position = fallback.find((photo) => photo.src === item.url)?.position;
        return { src: item.url, alt: item.alt, ...(position ? { position } : {}) };
      })
    : fallback;
}

export function lifeBookMedia(contents: SiteContents): {
  cover: BookPhoto;
  welcome: BookPhoto;
  eventsBackdrop: string;
  origin: BookPhoto[];
  chapters: EventChapter[];
  issues: ExtraIssue[];
} {
  const single = (id: string) => singleSlot(contents, "life", id);
  const list = (id: string) => listSlot(contents, "life", id);
  const isCustomized = (id: string) => {
    const slot = contents.pages.life?.[id];
    return Boolean(slot && "items" in slot && slot.customized);
  };
  return {
    cover: photo(single("cover"), COVER_ART),
    welcome: photo(single("welcome"), FIRST_PAGE_ART),
    eventsBackdrop:
      single("eventsBackdrop")?.url ||
      "https://images.kharis.org/site-images/main/30f91e40757f6bf2/events/praise-night/0I1A0489.jpg",
    origin: [KP2_PHOTOS.serviceBible, KP2_PHOTOS.serviceSaxophone, KP2_PHOTOS.welcomeSmile].map(
      (fallback, index) => photo(list("origin")[index], fallback),
    ),
    chapters: EVENT_CHAPTERS.map((event) => {
      const prefix = `event-${event.id}`;
      const panels = list(`${prefix}-panels`);
      const clip = list(`${prefix}-video`)[0];
      const splash = photo(single(`${prefix}-splash`), event.splash);
      return {
        ...event,
        splash,
        panels: [photo(panels[0], event.panels[0]), photo(panels[1], event.panels[1])],
        video:
          clip?.url && clip.kind === "video"
            ? {
                src: clip.url,
                poster:
                  clip.posterUrl ||
                  (clip.url === event.video?.src ? event.video.poster : splash.src),
              }
            : event.video,
        gallery: gallery(
          list(`${prefix}-gallery`),
          event.gallery,
          isCustomized(`${prefix}-gallery`),
        ),
      };
    }),
    issues: EXTRA_ISSUES.map((issue) => ({
      ...issue,
      cover: photo(single(`issue-${issue.id}-cover`), issue.cover),
      gallery: gallery(
        list(`issue-${issue.id}-gallery`),
        issue.gallery,
        isCustomized(`issue-${issue.id}-gallery`),
      ),
    })),
  };
}
