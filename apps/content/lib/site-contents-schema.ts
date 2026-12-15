import { LIFE_ACTIVITIES } from "../../../shared/life-activities";
import { HERO_SLIDES } from "../../../shared/hero-media";
import { DEPARTMENT_PAGES } from "../../../shared/department-pages";
import { QUIZ_SLIDESHOW_IMAGES } from "../../../shared/quiz-slideshow";
import { GLOBE_COUNTRY_PHOTOS } from "../../../shared/globe-country-photos";
import {
  EDITABLE_EVENT_CHAPTERS,
  EDITABLE_EXTRA_ISSUES,
  EVENT_CHAPTERS,
  EXTRA_ISSUES,
} from "../../kp2/components/life-book/data";
/** Website workspaces that own site-contents config. */
export type SiteContentsWorkspace = "kharis" | "kp2";

export function isSiteContentsWorkspace(
  value: string | null | undefined,
): value is SiteContentsWorkspace {
  return value === "kharis" || value === "kp2";
}

export type MediaKind = "image" | "video";

export type MediaItem = {
  kind: MediaKind;
  url: string;
  posterUrl: string;
  alt: string;
  /**
   * Set on items of a keyed section, naming what the slot is for (a Life
   * activity's slug, say). Without it a list is positional, which is only
   * safe while nothing can be inserted, removed or filtered out upstream.
   */
  key?: string;
};

export type SingleSlot = {
  url: string;
  alt: string;
};

export type ListSlot = {
  items: MediaItem[];
  /** Distinguishes a deliberately empty gallery from an untouched default. */
  customized?: boolean;
};

export type SectionKind = "single" | "fixedList" | "orderedList" | "deferred";

export type SectionDef = {
  id: string;
  label: string;
  hint: string;
  kind: SectionKind;
  /** fixedList / orderedList */
  itemCount?: number;
  /**
   * fixedList only: name each slot instead of numbering it. The editor
   * shows `label`, and saves `key` onto the item, so the binding survives
   * entries being reordered, hidden or added upstream. `itemCount` is
   * implied by its length.
   */
  items?: { key: string; label: string }[];
  /** orderedList: editors can add/remove */
  minItems?: number;
  maxItems?: number;
  /** Allow video (+ poster) in list/single slots */
  allowVideo?: boolean;
  /** This slot accepts a video only; a photo belongs in the separate image slot. */
  videoOnly?: boolean;
  /** Replace selected videos in the automatic YouTube message feed. */
  editor?: "youtube-overrides";
  /** Seed editable lists with the media already visible on the website. */
  seedFromDefaults?: boolean;
  /**
   * Allow a deliberately empty list to override its defaults.
   *
   * Only set this where the website reads the `customized` flag back. Today
   * that is the KP2 Life book alone, in `lifeBookMedia`, where a chapter with
   * no gallery yet is a real state. Everywhere else the readers take defaults
   * positionally (`listOrFallback` maps over the fallbacks, so the list cannot
   * be shorter than they are), and setting this would show an editor a cleared
   * band that the website still fills. Teach the reader first.
   */
  allowEmptyOverride?: boolean;
};

export type PageDef = {
  id: string;
  label: string;
  hint: string;
  sections: SectionDef[];
};

/**
 * Life activity slots, generated.
 *
 * Every photograph on /life already lives in shared/life-activities.ts, so
 * nothing here restates a URL: the schema reads the list for identity and
 * site-contents-defaults.ts reads it again for the built-in media. Hidden
 * and seasonal activities are included on purpose, and because the slots are
 * keyed, one going live does not shift anybody else\'s pictures.
 *
 * For a hidden activity the slot is not just preparation: filling its tunnel
 * slot is what switches it on. `hidden` means the words are ready and the
 * photography is not, so the photograph arriving answers it. A season is a
 * decision about the calendar and still only SEASONS can turn one of those on.
 */
/**
 * One slot per serving department, keyed on slug.
 *
 * Keyed rather than positional for the same reason the Life tunnel is: the
 * list decides which departments exist, and a positional slot would hand
 * Music's photograph to Live Visuals the moment one is added above it. The
 * key survives reordering.
 *
 * One surface: the cards on /life/departments. There was a per-department
 * page behind each too, until it turned out nothing had linked to those
 * since 19 November and they were removed.
 */
/**
 * One slot per country on the /locations globe.
 *
 * Keyed on the country name the branch data carries, because that is what
 * the globe groups markers by - so the key and the marker are the same
 * thing, and a country gaining or losing branches cannot shift a picture.
 *
 * There is no per-branch slot: the globe groups by country, and a branch
 * already carries its own photograph from the Branches admin, which is what
 * its pin shows.
 */
const COUNTRY_PHOTO_SECTION: SectionDef = {
  id: "countryPhotos",
  label: "Globe country photographs",
  hint: "One per country, shown on its marker card on the globe.",
  kind: "fixedList",
  items: GLOBE_COUNTRY_PHOTOS.map((entry) => ({
    key: entry.country,
    label: entry.country,
  })),
};

const DEPARTMENTS_SECTION: SectionDef = {
  id: "departments",
  label: "Department photographs",
  hint: "One per department, shown on its card on the departments page.",
  kind: "fixedList",
  items: DEPARTMENT_PAGES.map((department) => ({
    key: department.slug,
    label: department.title,
  })),
};

const TUNNEL_SECTION: SectionDef = {
  id: "tunnel",
  label: "Life tunnel",
  hint:
    "The photograph on each activity's tunnel wall. One slot per activity. " +
    "An activity marked \u201cnot on the site yet\u201d has its words written and is " +
    "waiting on a photograph: add one here and it appears on Life straight away.",
  kind: "fixedList",
  allowVideo: true,
  items: LIFE_ACTIVITIES.map((activity) => ({
    key: activity.slug,
    label: activity.hidden ? `${activity.title} (not on the site yet)` : activity.title,
  })),
};

const ACTIVITY_GALLERY_SECTIONS: SectionDef[] = LIFE_ACTIVITIES.map((activity) => ({
  id: `gallery:${activity.slug}`,
  label: `Gallery: ${activity.title}`,
  hint: activity.hidden
    ? `Extra photographs in the ${activity.title} panel. These alone do not put ${activity.title} on the site: its Life tunnel photograph is what does that.`
    : `Extra photographs in the ${activity.title} panel.`,
  kind: "orderedList",
  minItems: 0,
  maxItems: 60,
}));

const KP2_LIFE_SECTIONS: SectionDef[] = [
  { id: "cover", label: "Book cover", hint: "The front cover photograph.", kind: "single" },
  { id: "welcome", label: "Welcome page", hint: "The first page photograph.", kind: "single" },
  {
    id: "eventsBackdrop",
    label: "Our Moments background",
    hint: "The photograph behind the events book.",
    kind: "single",
  },
  {
    id: "origin",
    label: "Origin story photographs",
    hint: "Grow, serve and belong panels.",
    kind: "fixedList",
    itemCount: 3,
  },
  ...EDITABLE_EVENT_CHAPTERS.flatMap((event): SectionDef[] => [
    {
      id: `event-${event.id}-splash`,
      label: `${event.title}${EVENT_CHAPTERS.some((shown) => shown.id === event.id) ? "" : " (not currently displayed)"}: main photograph`,
      hint: "The chapter's opening photograph.",
      kind: "single",
    },
    {
      id: `event-${event.id}-panels`,
      label: `${event.title}${EVENT_CHAPTERS.some((shown) => shown.id === event.id) ? "" : " (not currently displayed)"}: story photographs`,
      hint: "The two photographs on the story page.",
      kind: "fixedList",
      itemCount: 2,
    },
    {
      id: `event-${event.id}-video`,
      label: `${event.title}${EVENT_CHAPTERS.some((shown) => shown.id === event.id) ? "" : " (not currently displayed)"}: opening video`,
      hint: "Optional video and its poster for the opening page.",
      kind: "fixedList",
      itemCount: 1,
      allowVideo: true,
      videoOnly: true,
    },
    {
      id: `event-${event.id}-gallery`,
      label: `${event.title}${EVENT_CHAPTERS.some((shown) => shown.id === event.id) ? "" : " (not currently displayed)"}: gallery`,
      hint: "Photographs shown when the gallery is opened.",
      kind: "orderedList",
      maxItems: 60,
      seedFromDefaults: true,
      allowEmptyOverride: true,
    },
  ]),
  ...EDITABLE_EXTRA_ISSUES.flatMap((issue): SectionDef[] => [
    {
      id: `issue-${issue.id}-cover`,
      label: `${issue.title}${EXTRA_ISSUES.some((shown) => shown.id === issue.id) ? "" : " (not currently displayed)"}: cover`,
      hint: "The adventure's cover photograph.",
      kind: "single",
    },
    {
      id: `issue-${issue.id}-gallery`,
      label: `${issue.title}${EXTRA_ISSUES.some((shown) => shown.id === issue.id) ? "" : " (not currently displayed)"}: gallery`,
      hint: "Photographs shown when the adventure is opened.",
      kind: "orderedList",
      maxItems: 60,
      seedFromDefaults: true,
      allowEmptyOverride: true,
    },
  ]),
];

export const KHARIS_PAGES: PageDef[] = [
  {
    id: "home",
    label: "Home",
    hint: "Hero rail, Know Us cards, building, testimonies and app screens.",
    sections: [
      {
        id: "hero",
        label: "Hero",
        /* "Panorama slides" described the band hero, which was deleted and
           replaced by a rail of upright photographs. The wording outlived
           it, so the panel was describing a hero nobody has seen in months. */
        hint: "Ordered hero photographs. The rail shows twelve at a time; a video shows its poster.",
        kind: "orderedList",
        minItems: 0,
        /* Never below what the site already ships. The old cap of 16 sat
           under the nineteen slides in shared/hero-media.ts, so the panel
           could not have held the hero even once its defaults were right. */
        maxItems: Math.max(24, HERO_SLIDES.length),
        allowVideo: true,
      },
      {
        id: "knowUs",
        label: "Know Us",
        hint: "Four cards under Get to Know Kharis.",
        kind: "fixedList",
        itemCount: 4,
      },
      {
        id: "buildHouse",
        label: "Build the House",
        hint: "Spurgeon / building fund photograph.",
        kind: "single",
      },
      {
        id: "testimonyPhotos",
        label: "Testimony photos",
        hint: "Decorative photos beside testimonies.",
        kind: "orderedList",
        minItems: 0,
        maxItems: 8,
      },
      {
        id: "appScreens",
        label: "App screens",
        hint: "Phone mock screenshots in the Messages on the go band.",
        kind: "orderedList",
        minItems: 0,
        maxItems: 6,
      },
    ],
  },
  {
    id: "about",
    label: "About",
    /* The scrolling About page was removed; the book is the only telling
       now, so these are its plates and insets rather than chapter heroes. */
    hint: "The plates and insets of the About book, in reading order.",
    sections: [
      {
        id: "cover",
        label: "Cover",
        hint: "Full-bleed cover photograph. A page is a PORTRAIT crop of a landscape frame — keep the subject in the middle half or it will be cut off.",
        kind: "single",
      },
      {
        id: "grace",
        label: "Grace plate",
        hint: "Full-bleed plate facing What Kharis means. Portrait crop: subject in the middle half.",
        kind: "single",
      },
      {
        id: "bible",
        label: "Belief inset",
        hint: "Band across the measure on the second Statement of Faith page.",
        kind: "single",
      },
      {
        id: "mission",
        label: "Mission inset",
        hint: "Band across the measure on the mission page.",
        kind: "single",
      },
      {
        id: "visionFamily",
        label: "Vision inset (first page)",
        hint: "Band across the measure on the first vision page.",
        kind: "single",
      },
      {
        id: "vision",
        label: "Vision inset (second page)",
        hint: "Band across the measure on the second vision page.",
        kind: "single",
      },
      {
        id: "together",
        label: "Leadership plate",
        hint: "Full-bleed plate of the pastors. Portrait crop: both of them need to be in the middle half of the frame.",
        kind: "single",
      },
      {
        id: "pastorPortraits",
        label: "Pastor portraits",
        hint: "One per pastor, in the order they appear in the book.",
        kind: "fixedList",
        itemCount: 2,
      },
    ],
  },
  {
    id: "life",
    label: "Life",
    hint: "Departments band and photographs, and a slot for every Life activity.",
    sections: [
      {
        id: "departmentsBand",
        label: "Departments band",
        hint: "Team photograph on the departments strip.",
        kind: "single",
      },
      /* The tunnel and the activity galleries are two views of one list, so
         both are generated from it. Adding an activity is one entry in
         shared/life-activities.ts: its tunnel slot and its gallery section
         appear here on their own. */
      DEPARTMENTS_SECTION,
      TUNNEL_SECTION,
      ...ACTIVITY_GALLERY_SECTIONS,
    ],
  },
  {
    id: "messages",
    label: "Messages",
    hint: "Device posters for the listen band. YouTube stays live from the API.",
    sections: [
      {
        id: "listenPosters",
        label: "Listen posters",
        hint: "Curated device / listen posters.",
        kind: "orderedList",
        minItems: 0,
        maxItems: 8,
      },
    ],
  },
  {
    id: "give",
    label: "Give",
    hint: "Hero photo stack and building photograph.",
    sections: [
      {
        id: "heroStack",
        label: "Hero stack",
        hint: "Three stacked thanksgiving photographs.",
        kind: "fixedList",
        itemCount: 3,
      },
      {
        id: "buildingPhoto",
        label: "Building photo",
        hint: "Spurgeon / building fund image.",
        kind: "single",
      },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    hint: "Hero spotlight photos and letter side photo.",
    sections: [
      {
        id: "heroSpotlight",
        label: "Hero spotlight",
        hint: "Four contact hero photographs.",
        kind: "fixedList",
        itemCount: 4,
      },
      {
        id: "letterPhoto",
        label: "Letter photo",
        hint: "Side photograph on the contact letter.",
        kind: "single",
      },
    ],
  },
  {
    id: "locations",
    label: "Locations",
    hint: "The globe's country markers.",
    sections: [COUNTRY_PHOTO_SECTION],
  },
  {
    id: "quiz",
    label: "Quiz",
    hint: "The slideshow behind the department discovery quiz.",
    sections: [
      {
        id: "slideshow",
        /* A pool that crossfades rather than a fixed set of places, so it is
           ordered like the home hero: add, remove and reorder freely. */
        label: "Slideshow",
        hint: "Photographs that crossfade behind the quiz heading.",
        kind: "orderedList",
        minItems: 0,
        maxItems: Math.max(16, QUIZ_SLIDESHOW_IMAGES.length),
      },
    ],
  },
];

export const KP2_PAGES: PageDef[] = [
  {
    id: "site",
    label: "Site-wide",
    hint: "Logos shown across KP2.",
    sections: [
      {
        id: "headerLogo",
        label: "Header logo",
        hint: "The KP2 logo in the navigation.",
        kind: "single",
      },
      {
        id: "churchLogo",
        label: "Church logo",
        hint: "The logo on the loading screen and branch placeholders.",
        kind: "single",
      },
      {
        id: "footerLogo",
        label: "Footer logo",
        hint: "The Evangelical Alliance logo in the footer.",
        kind: "single",
      },
    ],
  },
  {
    id: "home",
    label: "Home",
    hint: "Hero mosaic, intro, pastor, testimonies and app screens.",
    sections: [
      {
        id: "knowKharis",
        label: "Get to know Kharis",
        hint: "The About Us, The way we live and Our service to God cards.",
        kind: "fixedList",
        itemCount: 3,
      },
      {
        id: "heroMosaic",
        label: "Hero mosaic",
        hint: "Four panels. Prefer video with poster, or a still image.",
        kind: "fixedList",
        itemCount: 4,
        allowVideo: true,
      },
      {
        id: "introPhoto",
        label: "Intro photo",
        hint: "Photograph beside the intro copy.",
        kind: "single",
      },
      {
        id: "pastorPhoto",
        label: "Pastor photo",
        hint: "Pastor block photograph.",
        kind: "single",
      },
      /* These two bands seed from the defaults but deliberately have no
         `allowEmptyOverride`: an editor replaces the photographs, and cannot
         clear the band. The defaults are there so the homepage reads well
         with nothing set at all, which is the state it has to survive, and
         `listOrFallback` on the KP2 side keeps a slot for each of them
         whatever the draft holds. */
      {
        id: "testimonyPhotos",
        label: "Testimony photos",
        hint: "Decorative photos in the testimonies band.",
        kind: "orderedList",
        minItems: 0,
        maxItems: 8,
        seedFromDefaults: true,
      },
      {
        id: "appScreens",
        label: "App screens",
        hint: "The three app screens in the listening steps. Only the first three are shown.",
        kind: "orderedList",
        minItems: 0,
        maxItems: 6,
        seedFromDefaults: true,
      },
    ],
  },
  {
    /* The /mission route was renamed /about; the page component is still
       `pages/mission`, but the slots follow the URL an editor sees. */
    id: "about",
    label: "About",
    hint: "About / vision heroes, founders banner and leadership portraits.",
    sections: [
      {
        id: "aboutHero",
        label: "About hero",
        hint: "Parallax photograph at the top of the page.",
        kind: "single",
      },
      {
        id: "visionHero",
        label: "Vision hero",
        hint: "Photograph behind the Our Vision banner.",
        kind: "single",
      },
      {
        id: "foundersBanner",
        label: "Founders banner",
        hint: "Wide photograph across the Our Leadership banner.",
        kind: "single",
      },
      {
        id: "leadershipPortraits",
        label: "Leadership portraits",
        hint: "One per pastor, in the order they appear on the page.",
        kind: "fixedList",
        itemCount: 2,
      },
    ],
  },
  {
    id: "life",
    label: "Life",
    hint: "Photographs and videos throughout the Life comic book.",
    sections: KP2_LIFE_SECTIONS,
  },
  {
    id: "messages",
    label: "Messages",
    hint: "Messages page background and individual YouTube video replacements.",
    sections: [
      {
        id: "youtubeOverrides",
        label: "Message videos",
        hint: "Replace a video or its thumbnail while keeping the automatic YouTube feed.",
        kind: "orderedList",
        maxItems: 120,
        allowVideo: true,
        editor: "youtube-overrides",
      },
      {
        id: "heroBackground",
        label: "Hero background",
        hint: "Shown when no message video is available for the hero.",
        kind: "single",
      },
    ],
  },
  {
    id: "giving",
    label: "Giving",
    hint: "Giving page hero stack.",
    sections: [
      {
        id: "building",
        label: "Building fund photograph",
        hint: "The Spurgeon's Centre picture.",
        kind: "single",
      },
      {
        id: "heroStack",
        label: "Hero stack",
        hint: "Three stacked photographs.",
        kind: "fixedList",
        itemCount: 3,
      },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    hint: "Contact letter photograph.",
    sections: [
      {
        id: "letterPhoto",
        label: "Letter photo",
        hint: "Side photograph on the contact letter.",
        kind: "single",
      },
    ],
  },
  {
    id: "media",
    label: "Media",
    hint: "Media page hero.",
    sections: [
      {
        id: "hero",
        label: "Hero",
        hint: "Media page parallax photograph.",
        kind: "single",
      },
    ],
  },
  {
    id: "quiz",
    label: "Department quiz",
    hint: "The photographs behind the quiz introduction. Department videos are managed under Department Videos.",
    sections: [
      {
        id: "childrensIllustration",
        label: "Children's department illustration",
        hint: "The background on children's department recommendations.",
        kind: "single",
      },
      {
        id: "heroPhotos",
        label: "Quiz slideshow",
        hint: "The seven photographs in the opening slideshow.",
        kind: "fixedList",
        itemCount: 7,
      },
    ],
  },
];

export function pagesForWorkspace(workspace: SiteContentsWorkspace): PageDef[] {
  return workspace === "kp2" ? KP2_PAGES : KHARIS_PAGES;
}

export function pageDef(workspace: SiteContentsWorkspace, pageId: string) {
  return pagesForWorkspace(workspace).find((page) => page.id === pageId) ?? null;
}

export function siteContentsConfigKey(workspace: SiteContentsWorkspace) {
  return workspace === "kp2" ? "site_contents_kp2" : "site_contents_kharis";
}

export function emptyMediaItem(kind: MediaKind = "image"): MediaItem {
  return { kind, url: "", posterUrl: "", alt: "" };
}

export function emptySingleSlot(): SingleSlot {
  return { url: "", alt: "" };
}

/**
 * How many slots a fixed section has.
 *
 * A keyed section declares its slots in `items`, so that is the count; an
 * older positional one still uses `itemCount`. Everything that sizes or
 * truncates a list must go through here, or a keyed section reads as empty.
 */
export function sectionSlotCount(section: SectionDef): number {
  return section.items?.length ?? section.itemCount ?? 0;
}

export function emptyListSlot(
  count = 0,
  allowVideo = false,
  slots?: { key: string; label: string }[],
): ListSlot {
  return {
    items: Array.from({ length: count }, (_, index) => {
      const item = emptyMediaItem(allowVideo ? "image" : "image");
      const key = slots?.[index]?.key;
      return key ? { ...item, key } : item;
    }),
  };
}
