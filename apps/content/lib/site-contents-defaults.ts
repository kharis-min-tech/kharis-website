import { LIFE_ACTIVITIES } from "../../../shared/life-activities";
import { HERO_SLIDES } from "../../../shared/hero-media";
import { DEPARTMENT_PAGES } from "../../../shared/department-pages";
import { QUIZ_SLIDESHOW_IMAGES } from "../../../shared/quiz-slideshow";
import { GLOBE_COUNTRY_PHOTOS } from "../../../shared/globe-country-photos";
import {
  COVER_ART,
  FIRST_PAGE_ART,
  EDITABLE_EVENT_CHAPTERS,
  EDITABLE_EXTRA_ISSUES,
} from "../../kp2/components/life-book/data";
import { KP2_PHOTOS } from "../../kp2/lib/photography";
import type { MediaItem, SiteContentsWorkspace } from "./site-contents-schema";

export type DefaultMedia = Pick<MediaItem, "kind" | "url" | "posterUrl" | "alt">;

type SectionMeta = {
  /** Public path on that site (no origin). */
  path: string;
  /** Optional in-page hash without #. */
  hash?: string;
  /** Hardcoded CDN media the live site uses when Studio slots are empty. */
  defaults: DefaultMedia[];
};

type PageMeta = Record<string, SectionMeta>;
type WorkspaceMeta = Record<string, PageMeta>;

const img = (url: string, alt = ""): DefaultMedia => ({
  kind: "image",
  url,
  posterUrl: "",
  alt,
});

const vid = (url: string, posterUrl: string, alt = ""): DefaultMedia => ({
  kind: "video",
  url,
  posterUrl,
  alt,
});

/**
 * Life activity media, generated from the same list the schema reads and the
 * site renders. The alternative was copying ~190 CDN URLs into this file and
 * keeping them in step by hand, which would be wrong within a month.
 */
/**
 * Homepage hero, generated from the list apps/main actually renders.
 *
 * This was eight hand-copied slides against the site's nineteen, and the
 * gap mattered: `heroSlidesOrFallback` swaps the whole fallback out for
 * whatever Studio has saved, so the first editor to touch this panel would
 * have published the stale eight and dropped eleven photographs - the one
 * the rail opens on among them. Generating it means the panel cannot say
 * anything the page does not.
 */
const HOME_HERO_META = {
  path: "/",
  hash: "top",
  defaults: HERO_SLIDES.map((slide) =>
    slide.type === "video"
      ? vid(slide.src, slide.poster ?? "", slide.alt ?? "")
      : img(slide.src, slide.alt ?? ""),
  ),
};

/** One default per department, generated from the list both pages render. */
const DEPARTMENTS_META = {
  path: "/life/departments",
  defaults: DEPARTMENT_PAGES.map((department) => img(department.image, department.title)),
};

/** The globe's country markers, generated from the curated landmarks. */
const LOCATIONS_META: PageMeta = {
  countryPhotos: {
    path: "/locations",
    defaults: GLOBE_COUNTRY_PHOTOS.map((entry) => img(entry.photo, entry.country)),
  },
};

/** The quiz slideshow, generated from the list the page crossfades. */
const QUIZ_META: PageMeta = {
  slideshow: {
    path: "/quiz",
    defaults: QUIZ_SLIDESHOW_IMAGES.map((slide) => img(slide.src, slide.alt)),
  },
};

const LIFE_TUNNEL_META: PageMeta = {
  tunnel: {
    path: "/life",
    defaults: LIFE_ACTIVITIES.map((activity) =>
      activity.video
        ? vid(activity.video, activity.image, activity.alt)
        : img(activity.image, activity.alt),
    ),
  },
};

const LIFE_GALLERY_META: PageMeta = Object.fromEntries(
  LIFE_ACTIVITIES.map((activity) => [
    `gallery:${activity.slug}`,
    {
      path: `/life/${activity.slug}`,
      defaults: (activity.gallery ?? []).map((photo) => img(photo.src, photo.alt)),
    },
  ]),
);

const KHARIS: WorkspaceMeta = {
  home: {
    hero: HOME_HERO_META,
    knowUs: {
      path: "/",
      hash: "know",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/529646bbc41f3bc3/community.jpg",
          "About Us",
        ),
        img(
          "https://images.kharis.org/site-images/main/012b86affad979dd/home/kp2-community.webp",
          "A New Generation",
        ),
        img(
          "https://images.kharis.org/site-images/main/de005ef42ce5304e/get-involved-sax.jpg",
          "How We Serve God",
        ),
        img(
          "https://images.kharis.org/site-images/main/e06e47b90f538fed/events/singles-ball/ballroom-overview.jpg",
          "Our Way of Life",
        ),
      ],
    },
    buildHouse: {
      path: "/",
      hash: "give",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/8f521cd8c5d3a713/spurgeons-impression.jpg",
          "Spurgeon’s Centre",
        ),
      ],
    },
    testimonyPhotos: {
      path: "/",
      hash: "testimonies",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/283f42aec09d96a1/testimony-sharing.jpg",
          "A brother sharing his testimony on stage",
        ),
        img(
          "https://images.kharis.org/site-images/main/cc4f9c67e2c899e3/testimony-stage-1.jpg",
          "A sister sharing her testimony on stage",
        ),
        img(
          "https://images.kharis.org/site-images/main/f841b0d98ce0840e/testimony-stage-2.jpg",
          "Celebrating together after a testimony is shared on stage",
        ),
      ],
    },
    appScreens: {
      path: "/",
      hash: "vision",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/4275eecdf5e5a12c/app-steps/kharis-app-current-home.png",
          "App home",
        ),
        img(
          "https://images.kharis.org/site-images/main/f7dfca4f99bbe8a3/app-steps/kharis-app-current-player.png",
          "Media Player",
        ),
        img(
          "https://images.kharis.org/site-images/main/0706ed3bc435673c/app-steps/kharis-app-current-chapter.png",
          "Bible",
        ),
      ],
    },
  },
  about: {
    /* The scrolling About page was removed; /about is the book now, so these
       are its plates and insets, named for the job each photograph does on a
       page rather than for a chapter. */
    cover: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/4ac6c245a7e4d9c2/hero/impartation-celebration.jpg",
          "The congregation celebrating during an impartation service",
        ),
      ],
    },
    grace: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/16b531253b8a325e/grace-filled-prayer.jpg",
          "A row of people standing in prayer during a service, hands open",
        ),
      ],
    },
    bible: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/b65991e38ead9ab1/biblical-open-bible.jpg",
          "An open Bible held up in both hands during a service",
        ),
      ],
    },
    mission: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/11577f5e512c33cd/about-mission-outreach.jpg",
          "A Kharis member greeting two people sitting on a bench during a community outreach",
        ),
      ],
    },
    visionFamily: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/a080e8123b487573/vision-church-family.jpg",
          "The Kharis church family gathered outside after a Sunday service",
        ),
      ],
    },
    vision: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/60262eef48c53cc5/locations/london-sunday-smiles.jpg",
          "Members of Kharis London smiling during a service",
        ),
      ],
    },
    together: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/939d8adec4ef06d9/leadership/pastors-david-awo-1.jpg",
          "Pastors David and Awo Antwi sitting together, turned towards each other, laughing",
        ),
      ],
    },
    pastorPortraits: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/e9e8dcb4b016d8b0/leadership/pastor-david-preaching-3.jpg",
          "Pastor David Antwi",
        ),
        img(
          "https://images.kharis.org/site-images/main/4357479d442c3577/leadership/pastor-awo-preaching.jpg",
          "Pastor Awo Antwi",
        ),
      ],
    },
  },
  life: {
    departmentsBand: {
      path: "/life/departments",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/c7e0b460a01f93eb/about-vision-team-2048.jpg",
          "Departments band",
        ),
      ],
    },
    departments: DEPARTMENTS_META,
    ...LIFE_TUNNEL_META,
    ...LIFE_GALLERY_META,
  },
  locations: LOCATIONS_META,
  quiz: QUIZ_META,
  messages: {
    listenPosters: {
      path: "/messages",
      defaults: [
        img("https://i.ytimg.com/vi/KBFfpU0mX2U/maxresdefault.jpg", "Listen poster"),
        img("https://i.ytimg.com/vi/9uYPZYrTHIA/maxresdefault.jpg", "Listen poster"),
        img("https://i.ytimg.com/vi/NOiT8EPTMrg/maxresdefault.jpg", "Listen poster"),
        img("https://i.ytimg.com/vi/ys4CMmykRh8/maxresdefault.jpg", "Listen poster"),
      ],
    },
  },
  give: {
    heroStack: {
      path: "/give",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/8527db06a4968c60/give/thanksgiving-hands-raised.jpg",
        ),
        img(
          "https://images.kharis.org/site-images/main/e686a4818115ee4e/give/thanksgiving-hall.jpg",
        ),
        img(
          "https://images.kharis.org/site-images/main/72e8b112e585bed6/give/thanksgiving-heart-hands.jpg",
        ),
      ],
    },
    buildingPhoto: {
      path: "/give",
      hash: "building",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/8f521cd8c5d3a713/spurgeons-impression.jpg",
          "Building photo",
        ),
      ],
    },
  },
  contact: {
    heroSpotlight: {
      path: "/contact",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/56fc2395a9b23afb/contact/easter-welcome-wave.jpg",
        ),
        img(
          "https://images.kharis.org/site-images/main/421991ee4530d49b/contact/easter-door-greeter.jpg",
        ),
        img(
          "https://images.kharis.org/site-images/main/548f1d84de49653b/contact/after-service-handshake.jpg",
        ),
        img(
          "https://images.kharis.org/site-images/main/fb9b5e9814886abb/contact/service-prayer.jpg",
        ),
      ],
    },
    letterPhoto: {
      path: "/contact",
      hash: "write",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/67210f0fba54b6a1/contact/after-service-conversation.jpg",
          "Letter photo",
        ),
      ],
    },
  },
};

const KP2: WorkspaceMeta = {
  site: {
    headerLogo: {
      path: "/",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/2d0d7fb8b146df33/kp2-logo-new.png",
          "Kharis Phase 2",
        ),
      ],
    },
    churchLogo: {
      path: "/branches",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/113a6a24b1d3741b/kharis-logo.png",
          "Kharis Church",
        ),
      ],
    },
    footerLogo: {
      path: "/",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/7034e8bd749d082a/ea-logo-light.png",
          "Evangelical Alliance",
        ),
      ],
    },
  },
  home: {
    knowKharis: {
      path: "/",
      hash: "departments",
      defaults: [
        KP2_PHOTOS.baptismFamily,
        KP2_PHOTOS.serviceTogether,
        KP2_PHOTOS.serviceSaxophone,
      ].map((photo) => img(photo.src, photo.alt)),
    },
    heroMosaic: {
      path: "/",
      defaults: [
        vid(
          "https://images.kharis.org/site-images/kp2/d7e2929cd285968f/Choir-video.mp4",
          "https://images.kharis.org/site-images/kp2/88a52cf2f36e4dba/choir-video-poster.jpg",
        ),
        vid(
          "https://images.kharis.org/site-images/kp2/06c4e252e26bc25f/crowd.mp4",
          "https://images.kharis.org/site-images/kp2/6a42a25165e3e08a/crowd-poster.jpg",
        ),
        vid(
          "https://images.kharis.org/site-images/kp2/ba4f09f054519d29/choir2.mp4",
          "https://images.kharis.org/site-images/kp2/a20adefe3b0f9d7a/choir2-poster.jpg",
        ),
        vid(
          "https://images.kharis.org/site-images/kp2/785c2b4d533ea835/dancing.mp4",
          "https://images.kharis.org/site-images/kp2/2777b7351167f611/dancing-poster.jpg",
        ),
      ],
    },
    introPhoto: {
      path: "/",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/012b86affad979dd/photography/midweek-joy.webp",
          "Intro photo",
        ),
      ],
    },
    pastorPhoto: {
      path: "/",
      hash: "pastor",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/51390c9807aba7b8/pastor-david-smiling.jpg",
          "Pastor photo",
        ),
      ],
    },
    testimonyPhotos: {
      path: "/",
      hash: "testimonies",
      defaults: [
        img("https://images.kharis.org/site-images/kp2/fb9675c9cc674137/testimony-1.jpg"),
        img("https://images.kharis.org/site-images/kp2/2c9fe8d53a5b1d11/testimony-3.jpg"),
        img("https://images.kharis.org/site-images/kp2/f1508812f09a9ccd/testimony-2.jpg"),
      ],
    },
    appScreens: {
      path: "/",
      hash: "app",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/4275eecdf5e5a12c/app-steps/kharis-app-current-home.png",
        ),
        img(
          "https://images.kharis.org/site-images/main/f7dfca4f99bbe8a3/app-steps/kharis-app-current-player.png",
        ),
        img(
          "https://images.kharis.org/site-images/main/0706ed3bc435673c/app-steps/kharis-app-current-chapter.png",
        ),
      ],
    },
  },
  about: {
    /* The /mission route was renamed /about; these follow the URL an editor
       sees rather than the page component's name. */
    aboutHero: {
      path: "/about",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/31bf103fb4fe477c/photography/service-congregation.webp",
          "KP2 members listening together during a service",
        ),
      ],
    },
    visionHero: {
      path: "/about",
      hash: "vision",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/bc80ccf05c3ca167/photography/service-hall.webp",
          "The KP2 congregation during a service in the hall",
        ),
      ],
    },
    foundersBanner: {
      path: "/about",
      hash: "leadership",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/89bac3ce8136b680/leadership/pastors-david-awo-3.jpg",
          "Pastors David and Awo Antwi seated with the congregation during worship",
        ),
      ],
    },
    leadershipPortraits: {
      path: "/about",
      hash: "leadership",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/e666a073b590b3ff/leadership/pastor-david-sunday.jpg",
          "Pastor David",
        ),
        img(
          "https://images.kharis.org/site-images/main/ef23a725426d6b26/leadership/pastor-awo-preaching.jpg",
          "Pastor Awo",
        ),
      ],
    },
  },
  life: {
    cover: { path: "/life", defaults: [img(COVER_ART.src, COVER_ART.alt)] },
    welcome: { path: "/life", defaults: [img(FIRST_PAGE_ART.src, FIRST_PAGE_ART.alt)] },
    eventsBackdrop: {
      path: "/life",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/30f91e40757f6bf2/events/praise-night/0I1A0489.jpg",
          "Worship at Praise Night",
        ),
      ],
    },
    origin: {
      path: "/life",
      defaults: [KP2_PHOTOS.serviceBible, KP2_PHOTOS.serviceSaxophone, KP2_PHOTOS.welcomeSmile].map(
        (photo) => img(photo.src, photo.alt),
      ),
    },
    ...Object.fromEntries(
      EDITABLE_EVENT_CHAPTERS.flatMap((event) => [
        [
          `event-${event.id}-splash`,
          { path: "/life", defaults: [img(event.splash.src, event.splash.alt)] },
        ],
        [
          `event-${event.id}-panels`,
          { path: "/life", defaults: event.panels.map((photo) => img(photo.src, photo.alt)) },
        ],
        [
          `event-${event.id}-video`,
          {
            path: "/life",
            defaults: event.video ? [vid(event.video.src, event.video.poster)] : [],
          },
        ],
        [
          `event-${event.id}-gallery`,
          { path: "/life", defaults: event.gallery.map((photo) => img(photo.src, photo.alt)) },
        ],
      ]),
    ),
    ...Object.fromEntries(
      EDITABLE_EXTRA_ISSUES.flatMap((issue) => [
        [
          `issue-${issue.id}-cover`,
          { path: "/life", defaults: [img(issue.cover.src, issue.cover.alt)] },
        ],
        [
          `issue-${issue.id}-gallery`,
          { path: "/life", defaults: issue.gallery.map((photo) => img(photo.src, photo.alt)) },
        ],
      ]),
    ),
  },
  messages: {
    heroBackground: {
      path: "/messages",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/a991d1457f200aa6/pastor-david-at-pulpit.jpg",
          "Messages hero",
        ),
      ],
    },
  },
  giving: {
    building: {
      path: "/giving",
      hash: "building",
      defaults: [
        img(
          "https://images.kharis.org/site-images/main/8f521cd8c5d3a713/spurgeons-impression.jpg",
          "The Spurgeon's Centre",
        ),
      ],
    },
    heroStack: {
      path: "/giving",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/599428aa6430daa3/photography/service-worship.webp",
        ),
        img(
          "https://images.kharis.org/site-images/kp2/601ebdab17bb58b2/photography/service-prayer.webp",
        ),
        img(
          "https://images.kharis.org/site-images/kp2/c79c7900c6a54f8a/photography/midweek-worship.webp",
        ),
      ],
    },
  },
  contact: {
    letterPhoto: {
      path: "/contact",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/bfe5460ad188e880/photography/service-together.webp",
          "Letter photo",
        ),
      ],
    },
  },
  media: {
    hero: {
      path: "/media",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/be2ab3342be7242c/photography/service-camera.webp",
          "Media hero",
        ),
      ],
    },
  },
  quiz: {
    childrensIllustration: {
      path: "/quiz",
      defaults: [
        img(
          "https://images.kharis.org/site-images/kp2/43bd4a0c466fb815/illustrations/childrens-ministry-v2.webp",
          "A teacher sharing a Bible story with children",
        ),
      ],
    },
    heroPhotos: {
      path: "/quiz",
      defaults: [
        KP2_PHOTOS.serviceSaxophone,
        KP2_PHOTOS.serviceChoir,
        KP2_PHOTOS.serviceTogether,
        KP2_PHOTOS.serviceDuet,
        KP2_PHOTOS.bassDrama,
        KP2_PHOTOS.outreachConversation,
        KP2_PHOTOS.servicePrayer,
      ].map((photo) => img(photo.src, photo.alt)),
    },
  },
};

function meta(
  workspace: SiteContentsWorkspace,
  pageId: string,
  sectionId: string,
): SectionMeta | null {
  const pages = workspace === "kp2" ? KP2 : KHARIS;
  return pages[pageId]?.[sectionId] ?? null;
}

/**
 * The media a section falls back to, exactly as the website holds it.
 *
 * A file `publicAsset` has no manifest entry for is site-relative
 * (`/kp2/assets/...`), and it stays that way here. These defaults are not
 * only drawn: `seedFromDefaults`
 * copies them into the draft an editor then saves, so anything added here is
 * written into `app_config` verbatim. Resolving them against the website
 * origin would bake a workers.dev host (or `http://localhost:3001`, from a
 * developer's Studio) into stored content that outlives this environment.
 *
 * `studioMediaUrl` does that resolution at the DOM sinks instead, where it
 * affects the preview and nothing else.
 */
export function sectionDefaults(
  workspace: SiteContentsWorkspace,
  pageId: string,
  sectionId: string,
): DefaultMedia[] {
  return (meta(workspace, pageId, sectionId)?.defaults ?? []).map((item) => ({ ...item }));
}

/**
 * Origin for the public site preview.
 *
 * Localhost Studio points at the local dev servers. Otherwise this is read
 * from the environment, because the sites are not at kharis.org yet: that
 * host still serves the old WordPress site, and the Next apps are on their
 * workers.dev hostnames until the route in wrangler.jsonc is uncommented at
 * cutover. Sending an editor to kharis.org today lands them on a site where
 * none of these sections exist — which is the same kind of wrong as a stale
 * screenshot, so the default follows reality rather than the intended
 * destination. At cutover, set these two vars to https://kharis.org and
 * https://kharis.org/kp2; no code change needed.
 */
const MAIN_SITE_URL =
  process.env.NEXT_PUBLIC_MAIN_SITE_URL || "https://kharis-main.itadmin-a94.workers.dev";
const KP2_SITE_URL =
  process.env.NEXT_PUBLIC_KP2_SITE_URL || "https://kharis-kp2.itadmin-a94.workers.dev/kp2";

export function publicSiteOrigin(workspace: SiteContentsWorkspace) {
  if (
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
  ) {
    return workspace === "kp2" ? "http://localhost:3001" : "http://localhost:3000";
  }
  return (workspace === "kp2" ? KP2_SITE_URL : MAIN_SITE_URL).replace(/\/$/, "");
}

/**
 * KP2's built-in files live on the website origin, not on Studio's origin.
 *
 * Preview only. Never run this over a value on its way into a saved slot: the
 * origin it returns is whatever this Studio build was pointed at, which is a
 * workers.dev host today and a developer's localhost when Studio runs locally.
 */
export function studioMediaUrl(workspace: SiteContentsWorkspace, url: string) {
  if (workspace !== "kp2" || !url.startsWith("/kp2/")) return url;
  try {
    return new URL(url, publicSiteOrigin("kp2")).href;
  } catch {
    return url;
  }
}

export function sectionPreviewUrl(
  workspace: SiteContentsWorkspace,
  pageId: string,
  sectionId: string,
): string | null {
  const section = meta(workspace, pageId, sectionId);
  if (!section) {
    const fallbackPath = pageId === "home" ? "/" : pageId === "giving" ? "/giving" : `/${pageId}`;
    return `${publicSiteOrigin(workspace)}${fallbackPath}`;
  }
  const hash = section.hash ? `#${section.hash}` : "";
  return `${publicSiteOrigin(workspace)}${section.path}${hash}`;
}
